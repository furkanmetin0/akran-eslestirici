"""Canlı katmanın REST uçları: /api/live/...

WebSocket açılamazsa istemci bunlarla yoklamaya döner (GET /me her çağrıda "görüldü" sayılır).
Hamleler bugünkü POST /api/sessions/{id} ucundan gider (token'daki öğrenciyle).
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

import state
from birlikte_oyna.ortak import HamleHatasi
from kimlik.bagimliliklar import Kullanici, ogretmen_gerekli, ogretmen_mi

from . import durum, lobi, mesajlar, varlik
from .baglantilar import yonetici

router = APIRouter(prefix="/api/live", tags=["Canlı oyun"])
Ogretmen = [Depends(ogretmen_gerekli)]


def _ogrenci(k):
    if k["rol"] != "ogrenci":
        raise HTTPException(403, "Bu işlem öğrenci girişi ister.")
    varlik.gorulme(k["ogrenci_id"])
    return k["ogrenci_id"]


def _409(fn, *args):
    try:
        sonuc = fn(*args)
    except HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    yonetici.herkesi_durt()
    return sonuc


class HazirGirdi(BaseModel):
    hazir: bool = True


class DavetYaniti(BaseModel):
    kabul: bool


class MesajGirdi(BaseModel):
    oturum_id: str
    tur: str
    deger: str


class IkiliGirdi(BaseModel):
    a: str
    b: str


class YaziIzni(IkiliGirdi):
    izin: bool


@router.get("/me", summary="Canlı durum: varlık, davet, oturum görünümü, mesajlar")
def ben(k: Kullanici):
    ogrenci = _ogrenci(k)
    durum.duraklatma_guncelle()
    return durum.ogrenci_ozeti(ogrenci, kapanis_al=True)


@router.post("/ready", summary="Oyuna hazırım / şimdi değil")
def hazir(body: HazirGirdi, k: Kullanici):
    ogrenci = _ogrenci(k)
    _409(lobi.hazirim if body.hazir else lobi.hazir_degilim, ogrenci)
    return durum.ogrenci_ozeti(ogrenci)


@router.post("/invites/{davet_id}", summary="Davete yanıt: Başlayalım / Şimdi değil")
def davet(davet_id: str, body: DavetYaniti, k: Kullanici):
    ogrenci = _ogrenci(k)
    _409(lobi.davet_yanit, ogrenci, davet_id, body.kabul)
    return durum.ogrenci_ozeti(ogrenci)


@router.post("/code", summary="4 haneli oyun kodu oluştur (öğrenci ya da öğretmen)")
def kod(k: Kullanici):
    sahip = None if ogretmen_mi(k) else _ogrenci(k)
    return {"kod": _409(lobi.kod_olustur, sahip)}


@router.post("/code/{kod}", summary="Oyun koduna katıl")
def koda_katil(kod: str, k: Kullanici):
    ogrenci = _ogrenci(k)
    _409(lobi.koda_katil, ogrenci, kod)
    return durum.ogrenci_ozeti(ogrenci)


@router.post("/messages", summary="Oturum içi hazır cümle, emoji ya da izinli kısa yazı")
def mesaj(body: MesajGirdi, k: Kullanici):
    ogrenci = _ogrenci(k)
    o = state.OTURUMLAR.get(body.oturum_id)
    if not o:
        raise HTTPException(404, "Oturum bulunamadı")
    return _409(mesajlar.gonder, o, ogrenci, body.tur, body.deger)


# ---------- Öğretmen ----------


@router.get("/class", summary="Sınıfın bağlantı durumları", dependencies=Ogretmen)
def sinif():
    durum.duraklatma_guncelle()
    return durum.sinif_durumu()


@router.post(
    "/pair", summary="Öğretmenin kurduğu eşleşme: iki öğrenciye davet", dependencies=Ogretmen
)
def esle(body: IkiliGirdi):
    d = _409(lobi.ogretmen_daveti, body.a, body.b)
    return {"davet_id": d["davet_id"], "oyun": d["oyun"]}


@router.put("/free-text", summary="Bir ikili için serbest yazıya izin ver", dependencies=Ogretmen)
def serbest_yazi(body: YaziIzni):
    for i in (body.a, body.b):
        if i not in state.SINIF:
            raise HTTPException(404, f"Öğrenci bulunamadı: {i}")
    izin = mesajlar.izin_ayarla(body.a, body.b, body.izin)
    yonetici.herkesi_durt()
    return {"a": body.a, "b": body.b, "izin": izin}
