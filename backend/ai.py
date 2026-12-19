"""Köprü kartı: LLM'den gelir, olmazsa yedek kart.

LLM ayarları ortam değişkenlerinden (ya da repo kökündeki .env dosyasından) okunur:
  LLM_PROVIDER  anthropic (varsayılan) | openai
  LLM_API_KEY   sağlayıcının API anahtarı. Boşsa LLM çağrılmaz, yedek kart kullanılır.
  LLM_MODEL     isteğe bağlı model adı

Hata, geçersiz JSON, şemaya uymayan yanıt ya da 8 sn'yi aşan yanıt yedek karta düşer.
"""

import json
import os
import re
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FutureTimeout
from pathlib import Path
from typing import Literal

import httpx
from pydantic import BaseModel, ValidationError, model_validator

import state

ZAMAN_ASIMI_SN = 8
_havuz = ThreadPoolExecutor(max_workers=4)

VARSAYILAN_MODEL = {"anthropic": "claude-haiku-5-5", "openai": "gpt-4o-mini"}

# Kartta asla geçmemesi gereken ifadeler: tanı ve etiketleme dili.
YASAK_IFADELER = ("otizm", "otistik", "engelli", "hastalık", "özel gereksinim", "tanılı")


def _env_yukle():
    """Repo kökündeki .env dosyasını (varsa) ortam değişkenlerine ekler; var olanı ezmez."""
    env = Path(__file__).resolve().parents[1] / ".env"
    if not env.exists():
        return
    for satir in env.read_text(encoding="utf-8").splitlines():
        satir = satir.strip()
        if not satir or satir.startswith("#") or "=" not in satir:
            continue
        anahtar, deger = satir.split("=", 1)
        os.environ.setdefault(anahtar.strip(), deger.strip().strip('"').strip("'"))


_env_yukle()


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

    @model_validator(mode="after")
    def guvenli_dil(self):
        metin = json.dumps(self.model_dump(), ensure_ascii=False).lower()
        bulunan = [x for x in YASAK_IFADELER if x in metin]
        if bulunan:
            raise ValueError(f"Kartta etiketleyici ifade var: {bulunan}")
        if not 2 <= len(self.diyalog) <= 6:
            raise ValueError("Diyalog 2-6 hamle olmalı")
        return self


SISTEM_PROMPTU = """Sen ortaokul sınıfında iki öğrencinin birbirine ders anlattığı kısa bir \
akran oturumu için yapılandırılmış bir "köprü kartı" hazırlıyorsun.

Kurallar:
- Türkçe, kısa, somut ve olumlu cümleler kullan. Mecaz, deyim, ironi ve belirsiz ifade kullanma.
- Cevabı doğrudan söyleme ve formül ezberletme. Anlatan öğrenciye kendi cümleleriyle \
anlatmasını, örnek vermesini ya da göstermesini söyle.
- Diyalog hamleleri sıra gösterir. Her hamle "Şimdi sen anlat:", "Şimdi sen sor:", \
"Şimdi sen göster:" ya da "Şimdi sen söyle:" ile başlasın. 4 hamle yaz; anlatan ve öğrenen sırayla.
- Ortak görev, öğrencinin ilgi alanıyla ilgili, 60 saniyede çözülebilen tek bir sorudur.
- Anlama kontrolü, öğrenenin adımı anlayıp anlamadığını ölçen tek bir sorudur ve bir ipucu içerir.
- Her soruda 3 seçenek olsun. "dogru" doğru seçeneğin 0'dan başlayan sırasıdır. \
Matematiği dikkatle kontrol et.
- Hiçbir yerde tanı, engel ya da hastalık ifadesi kullanma; öğrenciyi etiketleme.

Yalnızca şu JSON nesnesini döndür, başka hiçbir şey yazma:
{"diyalog": [{"kim": "anlatan"|"ogrenen", "metin": "..."}],
 "hazir_cumleler": ["...", "...", "...", "..."],
 "ortak_gorev": {"soru": "...", "secenekler": ["...", "...", "..."], "dogru": 0},
 "anlama_kontrolu": {"soru": "...", "secenekler": ["...", "...", "..."], "dogru": 0,
                     "ipucu": "..."},
 "akran_ipucu": "İyi anlatıcı ve iyi dinleyici için tek cümlelik ipucu"}"""

ILGI_ALANI_ADI = {
    "trenler": "trenler",
    "uzay": "uzay",
    "hayvanlar": "hayvanlar",
    "blok_dunyasi": "bloklarla inşa oyunları",
}


def _kullanici_mesaji(girdi):
    return (
        f"Konu: {state.KONU['ad']}\n"
        f"Adım: {girdi.get('adim_adi', girdi.get('adim'))}\n"
        f"Anlatan öğrencinin ilgi alanı: {ILGI_ALANI_ADI.get(girdi.get('ilgi_alani'), 'trenler')}\n"
        f"Anlatan öğrencinin iletişim tercihi: {girdi.get('iletisim', 'yazili')} "
        "(yazili ise açıklamayı yazarak yapacak)\n"
        "Kartı hazırla."
    )


def _json_ayikla(metin):
    """Yanıttaki ilk JSON nesnesini çıkarır (```json bloklarına da dayanıklı)."""
    m = re.search(r"\{.*\}", metin, re.DOTALL)
    if not m:
        raise ValueError("Yanıtta JSON yok")
    return json.loads(m.group(0))


def _anthropic(anahtar, model, girdi, zaman_asimi):
    r = httpx.post(
        "https://api.anthropic.com/v1/messages",
        headers={
            "x-api-key": anahtar,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        },
        json={
            "model": model,
            "max_tokens": 1200,
            "system": SISTEM_PROMPTU,
            "messages": [{"role": "user", "content": _kullanici_mesaji(girdi)}],
        },
        timeout=zaman_asimi,
    )
    r.raise_for_status()
    metin = "".join(b.get("text", "") for b in r.json()["content"] if b.get("type") == "text")
    return _json_ayikla(metin)


def _openai(anahtar, model, girdi, zaman_asimi):
    r = httpx.post(
        "https://api.openai.com/v1/chat/completions",
        headers={"authorization": f"Bearer {anahtar}"},
        json={
            "model": model,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": SISTEM_PROMPTU},
                {"role": "user", "content": _kullanici_mesaji(girdi)},
            ],
        },
        timeout=zaman_asimi,
    )
    r.raise_for_status()
    return _json_ayikla(r.json()["choices"][0]["message"]["content"])


SAGLAYICILAR = {"anthropic": _anthropic, "openai": _openai}


def llm_kart(girdi: dict) -> dict:
    """LLM'den KopruKarti şemasına uyan bir sözlük ister.

    girdi: anlatan, ogrenen, adim, adim_adi, ilgi_alani, iletisim, sade_mod.
    Anahtar yoksa NotImplementedError verir; çağıran taraf yedek karta düşer.
    """
    anahtar = os.environ.get("LLM_API_KEY", "").strip()
    if not anahtar:
        raise NotImplementedError("LLM_API_KEY tanımlı değil")
    saglayici = os.environ.get("LLM_PROVIDER", "anthropic").strip().lower()
    if saglayici not in SAGLAYICILAR:
        raise ValueError(f"Bilinmeyen LLM_PROVIDER: {saglayici}")
    model = os.environ.get("LLM_MODEL", "").strip() or VARSAYILAN_MODEL[saglayici]
    return SAGLAYICILAR[saglayici](anahtar, model, girdi, ZAMAN_ASIMI_SN - 0.5)


def _yedek(girdi):
    kart = (
        state.YEDEK_KARTLAR.get(f"{girdi['anlatan']}-{girdi['ogrenen']}-{girdi['adim']}")
        or state.YEDEK_KARTLAR[girdi["adim"]]
    )
    return KopruKarti.model_validate(kart).model_dump()


def kopru_karti(girdi: dict):
    """Döner: (kart, kaynak). kaynak 'llm' ya da 'yedek'. 8 sn içinde geçerli yanıt yoksa yedek."""
    try:
        ham = _havuz.submit(llm_kart, girdi).result(timeout=ZAMAN_ASIMI_SN)
        return KopruKarti.model_validate(ham).model_dump(), "llm"
    except (FutureTimeout, ValidationError, NotImplementedError, Exception):
        return _yedek(girdi), "yedek"
