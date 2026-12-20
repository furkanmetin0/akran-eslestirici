"""Köprü kartı: Gemini'den gelir, olmazsa yedek kart.

Gemini diyaloğu, ilgi alanına göre ortak görevi ve akran ipucunu yazar. Puanlanan anlama
kontrolü sorusu ise her zaman doğruluğu elle kontrol edilmiş yedek havuzdan gelir: yapay zekâ
yanlış bir "doğru cevap" üretse bile öğrencinin ilerlemesi etkilenmez.
"""

import json
import os
import random
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FutureTimeout
from typing import Literal

from pydantic import BaseModel, ValidationError, model_validator

from app.cekirdek import durum
from app.yapay_zeka import gemini

ZAMAN_ASIMI_SN = float(os.environ.get("YZ_ZAMAN_ASIMI_SN", "10"))
_havuz = ThreadPoolExecutor(max_workers=4)


class Hamle(BaseModel):
    kim: Literal["anlatan", "ogrenen"]
    metin: str


class Soru(BaseModel):
    soru: str
    secenekler: list[str]
    dogru: int
    ipucu: str = ""

    @model_validator(mode="after")
    def dogru_aralikta(self):
        if not 2 <= len(self.secenekler) <= 4:
            raise ValueError("2-4 seçenek olmalı")
        if not 0 <= self.dogru < len(self.secenekler):
            raise ValueError("dogru, secenekler içinde olmalı")
        return self


class KopruKarti(BaseModel):
    diyalog: list[Hamle]
    hazir_cumleler: list[str]
    ortak_gorev: Soru
    anlama_kontrolu: Soru
    akran_ipucu: str = ""


ILGI_ADLARI = {
    "trenler": "trenler",
    "uzay": "uzay ve gezegenler",
    "hayvanlar": "hayvanlar",
    "blok_dunyasi": "bloklarla yapı kurma",
}

KART_ISTEGI = """Kesirler konusunda bir "köprü kartı" hazırla.
Bir öğrenci (anlatan) bu adımı iyi biliyor, sınıf arkadaşı (öğrenen) bu adımı öğreniyor.
Kart ikisinin sırayla konuşmasına rehberlik eder.

Adım: {adim} {adim_adi}
Örneklerde kullanılacak ilgi alanı: {ilgi}
Anlatanın tercih ettiği iletişim: {iletisim}
Sade görünüm: {sade}

Şu JSON nesnesini döndür:
{{
  "diyalog": [4 hamle; sırayla "anlatan", "ogrenen", "anlatan", "ogrenen"],
  "hazir_cumleler": [4 kısa cümle; öğrenenin tek dokunuşla gönderebileceği],
  "ortak_gorev": {{"soru": "...", "secenekler": [3 seçenek],
                  "dogru": doğru seçeneğin sırası (0'dan başlar)}},
  "akran_ipucu": "anlatana tek cümlelik iletişim önerisi"
}}
Her diyalog hamlesi {{"kim": "anlatan" ya da "ogrenen", "metin": "..."}} biçimindedir.
Diyalog hamleleri "Şimdi sen anlat:", "Şimdi sen sor:", "Şimdi sen göster:", "Şimdi sen söyle:"
gibi açık bir yönergeyle başlasın. Hiçbir hamle cevabı doğrudan söylemesin.
Ortak görev {ilgi} ile ilgili, somut sayılar içeren, 5. sınıf düzeyinde bir kesir sorusu olsun.
Doğru cevabı iki kez kontrol et.

Biçim örneği (içeriğini kopyalama, yalnızca biçimi gör):
{ornek}"""


def llm_kart(girdi: dict) -> dict:
    """Gemini'den diyalog, ortak görev ve akran ipucu ister.

    Öğrenci adı ya da kimliği gönderilmez. Anlama kontrolü sorusu yedek havuzdan eklenir.
    """
    if not gemini.etkin():
        raise NotImplementedError("GEMINI_API_KEY tanımlı değil")
    ornek = dict(durum.YEDEK_KARTLAR[girdi["adim"]])
    ornek.pop("havuz", None)
    ornek.pop("anlama_kontrolu", None)
    istek = KART_ISTEGI.format(
        adim=girdi["adim"],
        adim_adi=girdi["adim_adi"],
        ilgi=ILGI_ADLARI.get(girdi.get("ilgi_alani"), "günlük hayat"),
        iletisim=girdi.get("iletisim", "yazili"),
        sade="açık (çok kısa cümleler)" if girdi.get("sade_mod") else "kapalı",
        ornek=json.dumps(ornek, ensure_ascii=False),
    )
    ham = gemini.json_iste(istek, zaman_asimi=ZAMAN_ASIMI_SN)
    ham["anlama_kontrolu"] = _yedek(girdi)["anlama_kontrolu"]
    return ham


def _yedek(girdi):
    ozel = durum.YEDEK_KARTLAR.get(f"{girdi['anlatan']}-{girdi['ogrenen']}-{girdi['adim']}")
    if ozel:  # demo ikilisinin kartı sabit kalır
        return KopruKarti.model_validate(ozel).model_dump()
    kart = dict(durum.YEDEK_KARTLAR[girdi["adim"]])
    havuz = kart.pop("havuz", {})
    # Soru havuzundan rastgele seç: aynı adım her seferinde aynı soruyu sormasın.
    for alan in ("anlama_kontrolu", "ortak_gorev"):
        kart[alan] = random.choice([kart[alan], *havuz.get(alan, [])])
    return KopruKarti.model_validate(kart).model_dump()


def kopru_karti(girdi: dict):
    """Döner: (kart, kaynak). kaynak 'llm' ya da 'yedek'.

    Gemini kapalıysa, zaman aşımında, hatada ya da şemaya uymayan yanıtta yedek kart döner.
    """
    try:
        ham = _havuz.submit(llm_kart, girdi).result(timeout=ZAMAN_ASIMI_SN + 1)
        kart = KopruKarti.model_validate(ham)
        if len(kart.diyalog) < 2 or not kart.hazir_cumleler or gemini.yasak_var(ham):
            raise ValueError("Kart eksik ya da uygunsuz")
        return kart.model_dump(), "llm"
    except (FutureTimeout, ValidationError, NotImplementedError, Exception):
        return _yedek(girdi), "yedek"
