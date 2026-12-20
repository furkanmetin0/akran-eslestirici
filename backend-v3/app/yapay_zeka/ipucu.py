"""Takılan öğrenciye adım adım ipucu: Gemini'den gelir, olmazsa kurallı ipucu.

İpucu cevabı söylemez. Her yeni ipucu bir öncekinden biraz daha yol gösterir.
Gemini'ye öğrencinin adı, kimliği ya da yazdığı metin gönderilmez; yalnızca soru,
seçenekler, seçilen yanlış seçenek ve önceki ipuçları gider.
"""

import os
import re
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FutureTimeout

from pydantic import BaseModel, Field

from app.yapay_zeka import gemini

ZAMAN_ASIMI_SN = float(os.environ.get("YZ_IPUCU_ZAMAN_ASIMI_SN", "8"))
_havuz = ThreadPoolExecutor(max_workers=4)

# Gemini yoksa kullanılan kurallı ipuçları: adım başına, giderek daha yol gösteren sırayla.
KURAL_IPUCLARI = {
    "M1": [
        "Önce bütünün kaç eşit parçaya bölündüğünü say. Bu sayı paydadır.",
        "Sonra boyalı parçaları say. Bu sayı paydır.",
        "Kesri pay / payda diye yaz: üstte boyalı parça, altta bütün parça.",
    ],
    "M2": [
        "Denk kesirler aynı miktarı gösterir.",
        "Pay ve paydayı aynı sayıyla çarp ya da aynı sayıya böl.",
        "Her seçeneği sadeleştir. Sonuç verilen kesirle aynı mı, bak.",
    ],
    "M3": [
        "Önce paylara bak, sonra paydalara bak. Hangisi aynı?",
        "Paydalar aynıysa payı büyük olan kesir daha büyüktür.",
        "Paylar aynıysa paydası küçük olan kesrin her parçası daha büyüktür.",
    ],
    "M4": [
        "Soruda bütün nedir? Önce onu bul.",
        "Bütünü paydadaki sayı kadar eşit parçaya böl.",
        "Bir parçayı bulduktan sonra paydaki sayı kadar parçayı topla.",
    ],
}
GENEL_IPUCU = "Soruyu bir kez daha yavaşça oku. Sonra arkadaşına bir soru sor."

IPUCU_ISTEGI = """Bir öğrenci kesir sorusunda takıldı. Ona cevabı SÖYLEMEDEN tek bir ipucu ver.

Adım: {adim} {adim_adi}
Soru: {soru}
Seçenekler: {secenekler}
Doğru seçenek (öğrenciye SÖYLEME, yalnızca ipucunu doğru yöne çevirmek için): {dogru}
{secilen}
Daha önce verilen ipuçları: {onceki}
Bu {sira}. ipucu. {derinlik}

Kurallar:
- En fazla 2 kısa cümle.
- Doğru seçeneği, doğru seçeneğin metnini ya da sırasını yazma. "Doğru cevap" deme.
- Yanlış seçimi eleştirme. "Yanlış", "hata" kelimelerini kullanma.
- Önceki ipuçlarını tekrar etme.

Şu JSON nesnesini döndür: {{"ipucu": "..."}}"""

DERINLIK = {
    1: "Yalnızca neye bakması gerektiğini söyle.",
    2: "Hangi kuralı kullanacağını söyle.",
}
DERINLIK_SON = (
    "Kuralı küçük, farklı sayılarla bir örnekte göster; sorunun kendi sayılarını kullanma."
)


class Ipucu(BaseModel):
    ipucu: str = Field(min_length=3, max_length=300)


def _kural_ipucu(girdi: dict) -> str:
    """Önce adımın genel ipuçları, sonra sorunun kendi (en somut) ipucu; hepsi verildiyse genel."""
    adaylar = [*KURAL_IPUCLARI.get(girdi["adim"], [])[:2], girdi.get("hazir_ipucu", "")]
    adaylar += KURAL_IPUCLARI.get(girdi["adim"], [])[2:]
    onceki = girdi.get("onceki", [])
    return next((i for i in adaylar if i and i not in onceki), GENEL_IPUCU)


def _cevabi_soyluyor(metin: str, secenekler: list[str], dogru: int) -> bool:
    """İpucu doğru seçeneğin metnini içeriyorsa cevabı söylüyor sayılır."""
    dogru_metin = secenekler[dogru].strip().lower()
    kucuk = metin.lower()
    if re.fullmatch(r"[\d/\s?]+", dogru_metin):  # 2/5 gibi sayılar: tam eşleşme ara
        return re.search(rf"(?<![\d/]){re.escape(dogru_metin)}(?![\d/])", kucuk) is not None
    return dogru_metin in kucuk or "doğru cevap" in kucuk


def llm_ipucu(girdi: dict) -> str:
    if not gemini.etkin():
        raise NotImplementedError("GEMINI_API_KEY tanımlı değil")
    sira = len(girdi.get("onceki", [])) + 1
    secilen = girdi.get("secilen")
    istek = IPUCU_ISTEGI.format(
        adim=girdi["adim"],
        adim_adi=girdi["adim_adi"],
        soru=girdi["soru"],
        secenekler=" | ".join(girdi["secenekler"]),
        dogru=girdi["secenekler"][girdi["dogru"]],
        secilen=(
            f"Öğrencinin seçtiği: {girdi['secenekler'][secilen]}"
            if isinstance(secilen, int) and 0 <= secilen < len(girdi["secenekler"])
            else "Öğrenci henüz seçim yapmadı, ipucu istedi."
        ),
        onceki=" / ".join(girdi.get("onceki", [])) or "yok",
        sira=sira,
        derinlik=DERINLIK.get(sira, DERINLIK_SON),
    )
    veri = gemini.json_iste(istek, zaman_asimi=ZAMAN_ASIMI_SN, sicaklik=0.4)
    metin = Ipucu.model_validate(veri).ipucu.strip()
    if _cevabi_soyluyor(metin, girdi["secenekler"], girdi["dogru"]):
        raise ValueError("İpucu cevabı söylüyor")
    if re.search(r"\b(yanlış|hata)", metin.lower()):
        raise ValueError("İpucunda yargı dili var")
    return metin


def ipucu(girdi: dict):
    """Döner: (metin, kaynak). kaynak 'llm' ya da 'kural'.

    girdi: adim, adim_adi, soru, secenekler, dogru, secilen (int ya da None),
    onceki (verilen ipuçları), hazir_ipucu (sorunun kendi ipucu, varsa).
    """
    try:
        return _havuz.submit(llm_ipucu, girdi).result(timeout=ZAMAN_ASIMI_SN + 1), "llm"
    except (FutureTimeout, NotImplementedError, Exception):
        return _kural_ipucu(girdi), "kural"
