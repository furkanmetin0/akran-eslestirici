"""Hazırlık köşesi uçları: /api/prep/...

Sabit yollar (/tour, /phrases, /warmup/{id}) öğrenci yollarından önce tanımlanır.
Kural dışı istekler 409 ve öğrenciye gösterilebilir bir Türkçe mesajla döner.
"""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

import state
from birlikte_oyna.ortak import HamleHatasi
from kimlik.bagimliliklar import Kullanici, ogrenci_izni, yol_yetkisi

from . import anlatma_provasi, ilerleme, kaliplar, prova_arkadasi, tur

router = APIRouter(
    prefix="/api/prep", tags=["Hazırlık köşesi"], dependencies=[Depends(yol_yetkisi)]
)


def _ogrenci(ogrenci_id):
    if ogrenci_id not in state.SINIF:
        raise HTTPException(404, f"Öğrenci bulunamadı: {ogrenci_id}")


def _409(fn, *args):
    try:
        return fn(*args)
    except HamleHatasi as e:
        raise HTTPException(409, str(e)) from e


class ProvaHamlesi(BaseModel):
    tur: Literal["ipucu_paylas", "hazir_cumle", "cevap", "mola", "devam", "ayril"]
    deger: str | int | None = None


class Anlatim(BaseModel):
    adim: str
    metin: str  # yalnızca bu istekte kullanılır; saklanmaz, loglanmaz


def _ozet(ogrenci_id):
    return {
        **ilerleme.ozet(ogrenci_id),
        "anlatma_adimlari": anlatma_provasi.adimlar(ogrenci_id),
    }


class KalipSecimi(BaseModel):
    tur: str  # istasyon açılınca /phrases/start ile alınan tur kimliği
    durum: str
    secim: int


# ---------- Sabit yollar ----------


@router.get("/tour", summary="Uygulama turunun adımları")
def tur_adimlari():
    return tur.adimlar()


@router.get("/phrases", summary="Sohbet kalıbı durumları (işe yarar bilgisi gizli)")
def kalip_durumlari():
    return kaliplar.durumlar()


@router.get("/warmup/{prova_id}", summary="Isınma provasının görünümü")
def prova_gorunumu(prova_id: str, *, k: Kullanici):
    o = _409(prova_arkadasi.bul, prova_id)
    ogrenci_izni(k, o["ogrenci"])
    return prova_arkadasi.gorunum(o)


@router.post("/warmup/{prova_id}", summary="Isınma provasında hamle")
def prova_hamlesi(prova_id: str, body: ProvaHamlesi, *, k: Kullanici):
    o = _409(prova_arkadasi.bul, prova_id)
    ogrenci_izni(k, o["ogrenci"])
    return _409(prova_arkadasi.hamle, o, body.tur, body.deger)


# ---------- Öğrenci yolları ----------


@router.get("/{ogrenci_id}", summary="Panel özeti: dört istasyon ve sıradaki önerim")
def ozet(ogrenci_id: str):
    _ogrenci(ogrenci_id)
    return _ozet(ogrenci_id)


@router.post("/{ogrenci_id}/tour/complete", summary="Uygulama turunu tamamlandı say")
def tur_tamam(ogrenci_id: str):
    _ogrenci(ogrenci_id)
    tur.tamamla(ogrenci_id)
    return _ozet(ogrenci_id)


@router.post("/{ogrenci_id}/warmup", summary="Prova arkadaşıyla ısınma provası aç")
def prova_ac(ogrenci_id: str):
    _ogrenci(ogrenci_id)
    return prova_arkadasi.gorunum(prova_arkadasi.olustur(ogrenci_id))


@router.post("/{ogrenci_id}/phrases/start", summary="Sohbet kalıpları istasyonunu aç")
def kalip_baslat(ogrenci_id: str):
    _ogrenci(ogrenci_id)
    return kaliplar.baslat(ogrenci_id)


@router.post("/{ogrenci_id}/phrases", summary="Bir sohbet kalıbı seç")
def kalip_sec(ogrenci_id: str, body: KalipSecimi):
    _ogrenci(ogrenci_id)
    return _409(kaliplar.sec, ogrenci_id, body.tur, body.durum, body.secim)


@router.post("/{ogrenci_id}/explain", summary="Anlatma provası: kısa geri bildirim ve bir soru")
def anlat(ogrenci_id: str, body: Anlatim):
    _ogrenci(ogrenci_id)
    return _409(anlatma_provasi.anlat, ogrenci_id, body.adim, body.metin)
