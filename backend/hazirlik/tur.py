"""İstasyon 1: Uygulamayı tanı.

Oturum ekranının görsel bir kopyasında, sonuçsuz bir deneme modunda adım adım ilerlenir.
Adımlar data/hazirlik_turu.json'dan gelir. Bu modül hiçbir oturum açmaz; yalnızca turun
tamamlandığını kaydeder.
"""

import state

from . import ilerleme


def adimlar():
    return state.HAZIRLIK_TURU


def tamamla(ogrenci_id):
    ilerleme.tur_tamamla(ogrenci_id)
    return ilerleme.ozet(ogrenci_id)
