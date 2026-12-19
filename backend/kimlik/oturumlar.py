"""Bellekte token deposu. Sunucu yeniden başlayınca ya da /api/reset ile boşalır."""

import secrets

import state

# token -> {"rol": "ogrenci" | "ogretmen", "ogrenci_id",
#           "kapi": "ozel" | "ogrenci" | None, "olusturma"}
TOKENLAR: dict = {}


def olustur(rol, ogrenci_id=None, kapi=None):
    token = secrets.token_urlsafe(24)
    TOKENLAR[token] = {
        "rol": rol,
        "ogrenci_id": ogrenci_id,
        "kapi": kapi,
        "olusturma": state.simdi(),
    }
    return token


def bul(token):
    return TOKENLAR.get(token)


def sil(token):
    TOKENLAR.pop(token, None)


def temizle():
    TOKENLAR.clear()
