"""Çevrimiçi durumu.

WebSocket'i açık olan öğrenci bağlıdır. WebSocket açamayıp yoklamaya dönen istemci
GET /api/live/me ile görünür; 30 sn ses gelmezse "bağlı değil" sayılır.
Durumlar: cevrimici, hazir_bekliyor, oturumda, bagli_degil.
"""

import time

from .baglantilar import yonetici

PING_ARALIGI_SN = 10
ZAMAN_ASIMI_SN = 30

SON_GORULME: dict = {}  # ogrenci -> time.monotonic() (yalnızca yoklama yedeği)


def gorulme(ogrenci_id):
    SON_GORULME[ogrenci_id] = time.monotonic()


def unut(ogrenci_id):
    SON_GORULME.pop(ogrenci_id, None)


def bagli(ogrenci_id):
    if yonetici.bagli_mi(ogrenci_id):
        return True
    son = SON_GORULME.get(ogrenci_id)
    return son is not None and time.monotonic() - son < ZAMAN_ASIMI_SN


def temizle():
    SON_GORULME.clear()
