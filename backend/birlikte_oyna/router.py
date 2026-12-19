"""Birlikte Oyna uçları: /api/play/...

Oturum açma ve hamle uçları geriye uyum için /api/sessions altında kalır
(main.py); bu dosya beş adımın okuma ve yönetim uçlarını toplar.
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

import state
from kimlik.bagimliliklar import Kullanici, ogrenci_izni, ogretmen_gerekli, yol_yetkisi
from models import KararIn, TercihProfili
from ogretmen_paneli import kademeli, sinifa_acilma

from . import (
    akis,
    demo_kisayolu,
    isinma,
    kesif,
    ogretmen_karari,
    rehber,
    sinif_koprusu,
    tercihler,
    tesekkur,
)
from .ortak import HamleHatasi
from .oturum import ogrenci_gorunumu

# Yolda {ogrenci_id} ya da ?ogrenci= varsa token'daki öğrenciyle aynı olmalı (kimlik paketi).
router = APIRouter(prefix="/api/play", tags=["Birlikte Oyna"], dependencies=[Depends(yol_yetkisi)])
OGRETMEN = [Depends(ogretmen_gerekli)]


def _ogrenci(ogrenci_id):
    if ogrenci_id not in state.SINIF:
        raise HTTPException(404, f"Öğrenci bulunamadı: {ogrenci_id}")
    return state.SINIF[ogrenci_id]


class HazirimGirdi(BaseModel):
    hazirim: bool = True


# ---------- Akış ----------


@router.get("/flow/{ogrenci_id}", summary="Öğrenci beş adımın hangisinde")
def akis_durumu(ogrenci_id: str):
    _ogrenci(ogrenci_id)
    return akis.akis(ogrenci_id)


@router.get("/steps/{adim_id}", summary="Adım rehberi: amaç, roller, kurallar ve canlı veri")
def adim_rehberi(adim_id: str, ogrenci: str = "P7", *, k: Kullanici):
    if k["rol"] == "ogrenci":
        ogrenci = k["ogrenci_id"]
    _ogrenci(ogrenci)
    try:
        return rehber.adim(adim_id, ogrenci)
    except KeyError as e:
        raise HTTPException(404, f"Bilinmeyen adım: {adim_id}") from e


class AtlaGirdi(BaseModel):
    ogrenci: str = "P7"


@router.post(
    "/demo/jump/{adim_id}",
    summary="Sunum kısayolu: demoyu bu adıma getir",
    dependencies=OGRETMEN,
)
def demo_atla(adim_id: str, body: AtlaGirdi | None = None):
    body = body or AtlaGirdi()
    _ogrenci(body.ogrenci)
    try:
        return demo_kisayolu.git(adim_id, body.ogrenci)
    except HamleHatasi as e:
        raise HTTPException(409, str(e)) from e


# ---------- 1. Tercihler ----------


@router.get("/preferences/{ogrenci_id}", summary="Tercihler, etkileri ve son değişiklikler")
def tercih_profili(ogrenci_id: str):
    _ogrenci(ogrenci_id)
    return tercihler.profil(ogrenci_id)


@router.put("/preferences/{ogrenci_id}", summary="Tercihleri kaydet")
def tercih_kaydet(ogrenci_id: str, body: TercihProfili):
    _ogrenci(ogrenci_id)
    tercihler.kaydet(ogrenci_id, body.model_dump())
    return tercihler.profil(ogrenci_id)


@router.put("/ready/{ogrenci_id}", summary='Öğrencinin "Hazırım" bildirimi')
def hazirim(ogrenci_id: str, body: HazirimGirdi):
    _ogrenci(ogrenci_id)
    return tercihler.hazirim_ayarla(ogrenci_id, body.hazirim)


@router.get("/plan/{ogrenci_id}", summary='"Bugün ne olacak?" kartı')
def bugun_plani(ogrenci_id: str, es: str | None = None):
    _ogrenci(ogrenci_id)
    if es:
        _ogrenci(es)
    try:
        return tercihler.bugun_plani(ogrenci_id, es)
    except HamleHatasi as e:
        raise HTTPException(409, str(e)) from e


class DinlemeGirdi(BaseModel):
    dinlemek: bool = True


@router.put("/role/{ogrenci_id}", summary='Anlatıcı daveti: "önce dinlemek istiyorum"')
def rol_tercihi(ogrenci_id: str, body: DinlemeGirdi):
    _ogrenci(ogrenci_id)
    return tercihler.dinleme_tercihi(ogrenci_id, body.dinlemek)


@router.get("/discovery/{ogrenci_id}", summary="Aşama 0 Keşif: dört karelik hikaye")
def kesif_hikayesi(ogrenci_id: str):
    _ogrenci(ogrenci_id)
    return kesif.hikaye(ogrenci_id)


@router.post("/discovery/{ogrenci_id}/complete", summary="Keşfi tamamladım")
def kesif_tamam(ogrenci_id: str):
    _ogrenci(ogrenci_id)
    return kesif.tamamla(ogrenci_id)


class TesekkurGirdi(BaseModel):
    ogrenci: str
    secenek: str


@router.post("/sessions/{oturum_id}/thanks", summary="Teşekkür kartı gönder")
def tesekkur_gonder(oturum_id: str, body: TesekkurGirdi, *, k: Kullanici):
    ogrenci_izni(k, body.ogrenci)
    if oturum_id not in state.OTURUMLAR:
        raise HTTPException(404, f"Oturum bulunamadı: {oturum_id}")
    o = state.OTURUMLAR[oturum_id]
    try:
        tesekkur.gonder(o, body.ogrenci, body.secenek)
    except HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    return ogrenci_gorunumu(o, body.ogrenci)


# ---------- 2. Isınma oyunu ----------


@router.get("/warmup/games", summary="Isınma oyunları (cevapsız)")
def isinma_oyunlari(tema: str | None = None):
    return isinma.oyunlar(tema)


# ---------- 3. Öğretmen kararı ----------


@router.get("/decisions", summary="Bekleyen öneriler ve verilmiş kararlar")
def kararlar(ogrenci: str | None = None, *, k: Kullanici):
    """Öğrenci yalnızca kendi kararlarını okuyabilir; bütün liste öğretmenindir."""
    if not ogrenci:
        ogretmen_gerekli(k)
    if ogrenci:
        _ogrenci(ogrenci)
        return ogretmen_karari.ozet(ogrenci) | {"gecmis": ogretmen_karari.gecmis(ogrenci)}
    return {"bekleyen": ogretmen_karari.bekleyenler(), "gecmis": ogretmen_karari.gecmis()}


@router.post("/decisions/undo", summary="Son kararı geri al", dependencies=OGRETMEN)
def karar_geri_al():
    try:
        return ogretmen_karari.geri_al()
    except HamleHatasi as e:
        raise HTTPException(409, str(e)) from e


@router.post("/decisions/{oneri_id}", summary="Öneriye karar ver", dependencies=OGRETMEN)
def karar_ver(oneri_id: str, body: KararIn):
    try:
        sonuc = ogretmen_karari.karar_ver(oneri_id, body.karar, body.gerekce, body.yeni_arkadas)
    except HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    if not sonuc:
        raise HTTPException(404, "Öneri bulunamadı ya da zaten karar verildi")
    return sonuc


# ---------- Sınıfa açılma (Aşama 2 → 3) ----------


@router.get("/class-opening/{ogrenci_id}", summary="Sınıfa açılma: adımlar ve durum")
def sinifa_acilma_durumu(ogrenci_id: str):
    _ogrenci(ogrenci_id)
    return sinifa_acilma.ilerleme(ogrenci_id)


@router.post("/stage/{ogrenci_id}/back", summary="Öğrenci önceki aşamaya döner")
def onceki_asamaya_don(ogrenci_id: str):
    """Önceki aşamaya dönmek her zaman serbesttir; açıklama istenmez, kayda geçer."""
    o = _ogrenci(ogrenci_id)
    kp = o["kademeli_program"]
    if not kp.get("aktif") or kp["asama"] == 0:
        raise HTTPException(409, "Dönülecek önceki aşama yok")
    kademeli.asama_degistir(
        ogrenci_id, kp["asama"] - 1, "ogrenci", "Öğrenci önceki aşamaya dönmek istedi"
    )
    return sinifa_acilma.ilerleme(ogrenci_id)


# ---------- 5. Sınıf köprüsü ----------


@router.get("/bridge", summary="Sınıf köprüsü: taşlar ve mesaj")
def kopru():
    return sinif_koprusu.durum()
