"""FastAPI bağımlılıkları: kim istek yapıyor ve buna yetkisi var mı.

Token "Authorization: Bearer <token>" başlığından, WebSocket'te ?token= parametresinden okunur.

Demo modu: GIRIS_ZORUNLU=0 ya da değişken yoksa, token gönderilmeyen istek öğretmen yetkisiyle
kabul edilir (eski davranış, mevcut testler ve demo kısayolu). GIRIS_ZORUNLU=1 iken token şarttır.
Geçersiz bir token her iki modda da 401 döner.
"""

import os
from typing import Annotated

from fastapi import Depends, HTTPException, Request

from . import oturumlar

DEMO_OGRETMEN = {"rol": "ogretmen", "ogrenci_id": None, "kapi": None, "demo": True}

GIRIS_GEREKLI = "Önce giriş yapmalısın."
OTURUM_DUSTU = "Oturumun kapandı. Yeniden giriş yapabilirsin."
YALNIZ_OGRETMEN = "Bu bölüm öğretmen içindir."
YALNIZ_KENDIN = "Bu işlem yalnızca kendi hesabın için yapılabilir."


def giris_zorunlu():
    deger = os.environ.get("GIRIS_ZORUNLU", "0").strip().lower()
    return deger not in ("", "0", "false", "hayir", "no")


def token_oku(request):
    baslik = request.headers.get("authorization", "")
    if baslik.lower().startswith("bearer "):
        return baslik[7:].strip() or None
    return request.query_params.get("token") or None


def kullanici_bul(token):
    """Token'dan kullanıcıyı çözer; HTTP ve WebSocket aynı kuralı kullanır."""
    if token:
        k = oturumlar.bul(token)
        if not k:
            raise HTTPException(401, OTURUM_DUSTU)
        return {**k, "token": token}
    if giris_zorunlu():
        raise HTTPException(401, GIRIS_GEREKLI)
    return DEMO_OGRETMEN


def aktif_kullanici(request: Request):
    return kullanici_bul(token_oku(request))


Kullanici = Annotated[dict, Depends(aktif_kullanici)]


def ogretmen_mi(k):
    return k["rol"] == "ogretmen"


def ogretmen_gerekli(k: Kullanici):
    if not ogretmen_mi(k):
        raise HTTPException(403, YALNIZ_OGRETMEN)
    return k


Ogretmen = Annotated[dict, Depends(ogretmen_gerekli)]


def aktif_ogrenci(k: Kullanici):
    """Token'daki öğrencinin id'si. Öğretmen token'ında öğrenci yoktur."""
    if k["rol"] != "ogrenci":
        raise HTTPException(403, "Bu işlem öğrenci girişi ister.")
    return k["ogrenci_id"]


def ogrenci_izni(k, ogrenci_id):
    """Öğrenci yalnızca kendi adına işlem yapar; öğretmen herkes adına yapabilir."""
    if ogretmen_mi(k):
        return
    if ogrenci_id != k["ogrenci_id"]:
        raise HTTPException(403, YALNIZ_KENDIN)


def yol_yetkisi(request: Request, k: Kullanici):
    """Yolda {ogrenci_id} ya da sorguda ?ogrenci= varsa token'daki öğrenciyle aynı olmalı."""
    for deger in (request.path_params.get("ogrenci_id"), request.query_params.get("ogrenci")):
        if deger:
            ogrenci_izni(k, deger)
    return k
