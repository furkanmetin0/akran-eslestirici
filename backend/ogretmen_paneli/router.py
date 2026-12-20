"""Öğretmen paneli uçları: /api/teacher/students/..."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

import state
from kimlik.bagimliliklar import ogretmen_gerekli

from . import kademeli, ogrenci_karti

router = APIRouter(
    prefix="/api/teacher/students",
    tags=["Öğretmen paneli"],
    dependencies=[Depends(ogretmen_gerekli)],
)


def _ogrenci(ogrenci_id):
    if ogrenci_id not in state.SINIF:
        raise HTTPException(404, f"Öğrenci bulunamadı: {ogrenci_id}")


class ProgramGirdi(BaseModel):
    aktif: bool
    asama: int | None = None
    gerekce: str | None = None
    aile_onayi: bool = False  # programa alırken zorunlu
    ogrenci_onayi: bool = False  # programa alırken zorunlu


class TanidikGirdi(BaseModel):
    akranlar: list[str]
    akran_onayi: bool = False  # seçilen arkadaşların onayı alındı mı


class AsamaGirdi(BaseModel):
    yon: Literal["ileri", "geri"]
    gerekce: str | None = None


@router.get("/{ogrenci_id}", summary="Öğrenci kartı")
def kart(ogrenci_id: str):
    _ogrenci(ogrenci_id)
    return ogrenci_karti.kart(ogrenci_id)


@router.put("/{ogrenci_id}/program", summary="Kademeli programa al ya da çıkar")
def program(ogrenci_id: str, body: ProgramGirdi):
    _ogrenci(ogrenci_id)
    try:
        kademeli.program_ayarla(
            ogrenci_id,
            body.aktif,
            body.asama,
            body.gerekce,
            aile_onayi=body.aile_onayi,
            ogrenci_onayi=body.ogrenci_onayi,
        )
    except kademeli.KademeliHatasi as e:
        raise HTTPException(409, str(e)) from e
    return ogrenci_karti.kart(ogrenci_id)


@router.put("/{ogrenci_id}/familiar", summary="Tanıdık akran grubunu kaydet")
def tanidik(ogrenci_id: str, body: TanidikGirdi):
    _ogrenci(ogrenci_id)
    try:
        kademeli.tanidik_ayarla(ogrenci_id, body.akranlar, body.akran_onayi)
    except kademeli.KademeliHatasi as e:
        raise HTTPException(409, str(e)) from e
    return ogrenci_karti.kart(ogrenci_id)


@router.post("/{ogrenci_id}/stage", summary="Aşamayı bir ileri ya da geri al")
def asama(ogrenci_id: str, body: AsamaGirdi):
    _ogrenci(ogrenci_id)
    try:
        kademeli.asama_adim(ogrenci_id, body.yon, body.gerekce)
    except kademeli.KademeliHatasi as e:
        raise HTTPException(409, str(e)) from e
    return ogrenci_karti.kart(ogrenci_id)
