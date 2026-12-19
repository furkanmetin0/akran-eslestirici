"""Teşekkür kartı: uzman istasyonu bitince öğrenciler birbirine hazır bir cümleyle teşekkür eder.

Hazır seçenekler güvenli ve olumludur; serbest metin yoktur. Kart isteğe bağlıdır,
gönderilmemesi hiçbir yerde eksik olarak görünmez.
"""

import state

from .ortak import HamleHatasi, diger

SECENEKLER = [
    {"id": "net", "metin": "Açıklaman çok netti."},
    {"id": "sabir", "metin": "Sabırla dinlediğin için teşekkürler."},
    {"id": "birlikte", "metin": "Seninle çalışmak güzeldi."},
    {"id": "ornek", "metin": "Verdiğin örnek işime yaradı."},
]


def gonder(oturum, ogrenci, secenek_id):
    if ogrenci not in oturum["ogrenciler"]:
        raise HamleHatasi("Bu öğrenci oturumda değil")
    if not oturum["bitti"] or oturum.get("ayrilan"):
        raise HamleHatasi("Teşekkür kartı oturum başarıyla bitince gönderilir")
    secenek = next((s for s in SECENEKLER if s["id"] == secenek_id), None)
    if not secenek:
        raise HamleHatasi("Böyle bir teşekkür kartı yok")
    if any(t["gonderen"] == ogrenci for t in oturum["tesekkurler"]):
        raise HamleHatasi("Teşekkür kartını zaten gönderdin")
    kart = {
        "gonderen": ogrenci,
        "alan": diger(oturum, ogrenci),
        "gonderen_ad": state.SINIF[ogrenci]["ad"],
        "metin": secenek["metin"],
        "zaman": state.simdi(),
    }
    oturum["tesekkurler"].append(kart)
    return kart
