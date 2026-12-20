"""Gemini ile konuşan tek yer.

Ayarlar ortam değişkenlerinden gelir (Render > kopruacik-api > Environment ya da yerelde .env):
  GEMINI_API_KEY  Google AI Studio anahtarı. Boşsa Gemini hiç çağrılmaz; yedek kartlar ve
                  kurallı ipuçları kullanılır.
  GEMINI_MODEL    İsteğe bağlı model adı. Varsayılan: gemini-flash-latest.

Anahtar yalnızca sunucuda durur: frontend'e, loglara ya da yanıtlara hiç girmez.
Öğrencinin adı ve kimliği Gemini'ye gönderilmez; yalnızca adım, ilgi alanı ve soru gider.
"""

import json
import os
import re

import httpx

VARSAYILAN_MODEL = "gemini-flash-latest"
ADRES = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

# Üretilen metinde asla geçmemesi gereken ifadeler: tanı ve etiketleme dili.
YASAK_IFADELER = (
    "otizm",
    "otistik",
    "engelli",
    "hastalık",
    "özel gereksinim",
    "tanılı",
    "tanı ",
    "bozukluk",
)

# Bütün isteklere eklenen ortak kurallar.
ORTAK_KURALLAR = """Sen 5. sınıf matematik dersinde iki sınıf arkadaşının birlikte
çalışmasına yardım eden bir araçsın.
Kurallar:
- Türkçe yaz. Kısa, net cümleler kur. Bir cümlede tek fikir olsun.
- Mecaz, deyim, ironi ve şaka kullanma. Her şeyi düz ve somut söyle.
- Hiçbir öğrenciyi etiketleme. Tanı, hastalık, duygu ya da kişilik hakkında hiçbir şey yazma.
- Rekabet, puan, süre ya da yarış dili kullanma. Yanlış cevap bir sorun değildir.
- Yalnızca istenen JSON nesnesini döndür. JSON dışında hiçbir şey yazma."""


class GeminiHatasi(Exception):
    pass


def etkin() -> bool:
    return bool(os.environ.get("GEMINI_API_KEY", "").strip())


def model_adi() -> str:
    return os.environ.get("GEMINI_MODEL", "").strip() or VARSAYILAN_MODEL


def yasak_var(veri) -> bool:
    """Sözlük, liste ya da metnin herhangi bir yerinde yasak ifade var mı?"""
    metin = json.dumps(veri, ensure_ascii=False).lower()
    return any(y in metin for y in YASAK_IFADELER)


def _json_ayikla(metin: str):
    metin = metin.strip()
    # Model bazen ```json ... ``` ile sarar.
    eslesme = re.search(r"```(?:json)?\s*(.*?)```", metin, re.S)
    if eslesme:
        metin = eslesme.group(1).strip()
    return json.loads(metin)


def json_iste(istek: str, zaman_asimi: float = 8.0, sicaklik: float = 0.7) -> dict:
    """Gemini'ye sorar, yanıtı JSON sözlük olarak döndürür. Her hatada GeminiHatasi verir."""
    anahtar = os.environ.get("GEMINI_API_KEY", "").strip()
    if not anahtar:
        raise GeminiHatasi("GEMINI_API_KEY tanımlı değil")
    govde = {
        "systemInstruction": {"parts": [{"text": ORTAK_KURALLAR}]},
        "contents": [{"role": "user", "parts": [{"text": istek}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": sicaklik,
        },
    }
    try:
        yanit = httpx.post(
            ADRES.format(model=model_adi()),
            headers={"x-goog-api-key": anahtar, "Content-Type": "application/json"},
            json=govde,
            timeout=zaman_asimi,
        )
    except httpx.HTTPError as e:
        raise GeminiHatasi(f"Gemini'ye ulaşılamadı: {type(e).__name__}") from e
    if yanit.status_code != 200:
        # Yanıt gövdesi loglanmaz; anahtar ya da istek içeriği sızmasın.
        raise GeminiHatasi(f"Gemini {yanit.status_code} döndü")
    try:
        parcalar = yanit.json()["candidates"][0]["content"]["parts"]
        metin = "".join(p.get("text", "") for p in parcalar if not p.get("thought"))
        veri = _json_ayikla(metin)
    except (KeyError, IndexError, TypeError, ValueError) as e:
        raise GeminiHatasi("Gemini yanıtı okunamadı") from e
    if not isinstance(veri, dict):
        raise GeminiHatasi("Gemini yanıtı bir JSON nesnesi değil")
    if yasak_var(veri):
        raise GeminiHatasi("Yanıtta yasak ifade var")
    return veri
