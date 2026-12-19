"""Giriş uçları: /api/auth/...

Öğrenci listesi iki kapıda da aynıdır (bütün sınıf, aynı sırayla) ve kademeli program,
aşama ya da tanı bilgisi içermez. Yanlış resimli şifre sakin bir mesajla 401 döner.
"""

import os
import secrets
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import state

from . import oturumlar, resimli_sifre
from .bagimliliklar import Kullanici

router = APIRouter(prefix="/api/auth", tags=["Giriş"])

VARSAYILAN_PIN = "1234"
AVATAR_RENKLERI = [
    "#3d7fe6",
    "#2f9a68",
    "#7b5ce0",
    "#ef9d2a",
    "#ff6b4a",
    "#1f9bb5",
    "#d4508a",
    "#5a6acf",
]


def ogretmen_pini():
    return os.environ.get("OGRETMEN_PIN", "").strip() or VARSAYILAN_PIN


def pin_ayarli_mi():
    return bool(os.environ.get("OGRETMEN_PIN", "").strip())


def avatar_rengi(ogrenci_id):
    n = int("".join(ch for ch in ogrenci_id if ch.isdigit()) or 0)
    return AVATAR_RENKLERI[n % len(AVATAR_RENKLERI)]


class GirisGirdi(BaseModel):
    sinif_kodu: str
    ogrenci_id: str
    resimler: list[str]
    kapi: Literal["ozel", "ogrenci"] = "ogrenci"


class OgretmenGirdi(BaseModel):
    pin: str


def _kod_denetle(sinif_kodu):
    if not resimli_sifre.kod_dogru(sinif_kodu):
        raise HTTPException(404, "Bu sınıf kodunu bulamadık. Öğretmenine sorabilirsin.")


@router.get("/classes/{sinif_kodu}/students", summary="Sınıf listesi: yalnızca ad ve avatar")
def ogrenciler(sinif_kodu: str):
    _kod_denetle(sinif_kodu)
    return [
        {"id": o["id"], "ad": o["ad"], "avatar_rengi": avatar_rengi(o["id"])}
        for o in sorted(state.SINIF.values(), key=lambda o: int(o["id"][1:] or 0))
        if o["id"] in resimli_sifre.SIFRELER
    ]


@router.get("/picture-pool", summary="Resimli şifrenin 9 resmi")
def resim_havuzu():
    return resimli_sifre.HAVUZ


@router.post("/login", summary="Öğrenci girişi: sınıf kodu, ad ve resimli şifre")
def giris(body: GirisGirdi):
    _kod_denetle(body.sinif_kodu)
    if body.ogrenci_id not in state.SINIF:
        raise HTTPException(404, "Bu adı listede bulamadık. Öğretmenine sorabilirsin.")
    if not resimli_sifre.dogrula(body.ogrenci_id, body.resimler):
        raise HTTPException(401, resimli_sifre.hata_mesaji(body.ogrenci_id))
    token = oturumlar.olustur("ogrenci", body.ogrenci_id, body.kapi)
    return {
        "token": token,
        "rol": "ogrenci",
        "ogrenci_id": body.ogrenci_id,
        "ad": state.SINIF[body.ogrenci_id]["ad"],
        "kapi": body.kapi,
        # Kapı yalnızca görünümü seçer; kademeli kurallar sunucuda öğretmenin ayarından gelir.
        "sade_gorunum_varsayilan": body.kapi == "ozel",
    }


@router.post("/teacher-login", summary="Öğretmen girişi (PIN)")
def ogretmen_girisi(body: OgretmenGirdi):
    if not secrets.compare_digest(body.pin.strip(), ogretmen_pini()):
        raise HTTPException(401, "PIN eşleşmedi. Yeniden deneyebilirsin.")
    return {"token": oturumlar.olustur("ogretmen"), "rol": "ogretmen"}


@router.get("/me", summary="Bu cihazda kim giriş yaptı")
def ben(k: Kullanici):
    oid = k.get("ogrenci_id")
    return {
        "rol": k["rol"],
        "ogrenci_id": oid,
        "ad": state.SINIF[oid]["ad"] if oid in state.SINIF else None,
        "kapi": k.get("kapi"),
        "demo": bool(k.get("demo")),
    }


@router.post("/logout", summary="Çıkış")
def cikis(k: Kullanici):
    if k.get("token"):
        oturumlar.sil(k["token"])
    return {"ok": True}
