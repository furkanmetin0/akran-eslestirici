"""Resimli şifre: 9 resimden önceden belirlenmiş 3'ünü sırayla seçmek.

Demo şifreleri data/giris.json'dadır (hayali sınıf). Yanlış seçimde kilit, sayaç ya da
ceza yoktur; hata sayısı yalnızca "Öğretmenine sorabilirsin" mesajını seçmek için tutulur.
"""

import state

HAVUZ = ["elma", "balik", "yildiz", "gunes", "kedi", "agac", "top", "bulut", "kalem"]
OGRETMENE_SOR_ESIGI = 5

_GIRIS = state.load_json("giris.json")
SINIF_KODU = _GIRIS["sinif_kodu"]
SIFRELER: dict = _GIRIS["resimli_sifreler"]

HATALAR: dict = {}  # ogrenci_id -> art arda yanlış deneme sayısı

YANLIS_MESAJI = "Bu sıra olmadı. Baştan seçebilirsin."
OGRETMENE_SOR_MESAJI = "Öğretmenine sorabilirsin."


def kod_dogru(sinif_kodu):
    return (sinif_kodu or "").strip().upper() == SINIF_KODU


def dogrula(ogrenci_id, resimler):
    """Sıra doğruysa True ve hata sayısı sıfırlanır; değilse hata sayısı bir artar."""
    dogru = ogrenci_id in SIFRELER and list(resimler) == SIFRELER[ogrenci_id]
    if dogru:
        HATALAR.pop(ogrenci_id, None)
    else:
        HATALAR[ogrenci_id] = HATALAR.get(ogrenci_id, 0) + 1
    return dogru


def hata_mesaji(ogrenci_id):
    if HATALAR.get(ogrenci_id, 0) >= OGRETMENE_SOR_ESIGI:
        return OGRETMENE_SOR_MESAJI
    return YANLIS_MESAJI


def temizle():
    HATALAR.clear()
