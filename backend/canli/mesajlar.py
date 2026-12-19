"""Oturum içi iletişim: hazır cümle, emoji ve (öğretmen izin verdiyse) kısa yazı.

Yazılan metinler yalnızca oturum sürerken bellekte durur; oturum bitince silinir.
Log'a, GECMIS'e ya da başka bir yere yazılmaz.
"""

from birlikte_oyna.ortak import HamleHatasi, ikili_anahtari
from hazirlik.prova_arkadasi import EMOJI_CUMLELERI

YAZI_EN_COK = 80

GENEL_KALIPLAR = (
    "Merhaba!",
    "Sıra sende.",
    "Bir dakika düşünüyorum.",
    "Tekrar söyler misin?",
    "Güzel fikir!",
    "Teşekkür ederim.",
)

MESAJLAR: dict = {}  # oturum_id -> [{"ogrenci", "tur", "deger"}]
YAZI_IZNI: set = set()  # öğretmenin serbest yazıya izin verdiği ikililer ("P1-P7")


def kaliplar(o):
    oyun = o.get("oyun") or {}
    return list(dict.fromkeys([*oyun.get("hazir_cumleler", []), *GENEL_KALIPLAR]))


def yazi_izni(a, b):
    return ikili_anahtari(a, b) in YAZI_IZNI


def izin_ayarla(a, b, izin):
    anahtar = ikili_anahtari(a, b)
    if izin:
        YAZI_IZNI.add(anahtar)
    else:
        YAZI_IZNI.discard(anahtar)
    return izin


def gonder(o, ogrenci, tur, deger):
    if ogrenci not in o["ogrenciler"]:
        raise HamleHatasi("Bu oturumda değilsin.")
    if o["bitti"]:
        raise HamleHatasi("Oturum bitti.")
    metin = str(deger or "").strip()
    if tur == "kalip":
        if metin not in kaliplar(o):
            raise HamleHatasi("Hazır cümlelerden birini seçebilirsin.")
    elif tur == "emoji":
        if metin not in EMOJI_CUMLELERI:
            raise HamleHatasi("Emoji düğmelerinden birini seçebilirsin.")
    elif tur == "yazi":
        if not yazi_izni(*o["ogrenciler"]):
            raise HamleHatasi("Bu oturumda hazır cümleler ve emojiler kullanılıyor.")
        if not metin or len(metin) > YAZI_EN_COK:
            raise HamleHatasi(f"Kısa bir cümle yazabilirsin (en çok {YAZI_EN_COK} harf).")
    else:
        raise HamleHatasi("Bu mesaj türü yok.")
    kayit = {
        "no": len(MESAJLAR.get(o["id"], [])) + 1,
        "ogrenci": ogrenci,
        "tur": tur,
        "deger": metin,
    }
    MESAJLAR.setdefault(o["id"], []).append(kayit)
    return kayit


def liste(oturum_id):
    return list(MESAJLAR.get(oturum_id, []))


def sil(oturum_id):
    MESAJLAR.pop(oturum_id, None)


def temizle():
    MESAJLAR.clear()
    YAZI_IZNI.clear()
