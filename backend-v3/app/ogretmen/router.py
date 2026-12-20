import os
from typing import Literal

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field, field_validator

from app.cekirdek import durum
from app.cekirdek.yardimci import ogrenci_getir, ozet
from app.ogretmen import kurallar
from app.sinif.router import yeni_ogrenci
from app.sinif.sema import Iletisim, IlgiAlani, TercihProfili

router = APIRouter(prefix="/teacher", tags=["öğretmen"])


class KararIn(BaseModel):
    karar: Literal["uygula", "yok_say"]


def _ad_temizle(v: str) -> str:
    v = " ".join(v.split())
    if not v:
        raise ValueError("Ad boş olamaz")
    return v


class OgrenciIn(BaseModel):
    """Yalnızca ad ve tercihler. Tanı, duygu ya da kişilik alanı bilerek yoktur."""

    ad: str = Field(min_length=1, max_length=40)
    ilgi_alani: IlgiAlani = "trenler"
    iletisim: Iletisim = "yazili"
    sade_mod: bool = False

    _ad = field_validator("ad")(_ad_temizle)


class AdIn(BaseModel):
    ad: str = Field(min_length=1, max_length=40)

    _ad = field_validator("ad")(_ad_temizle)


def _pin_kontrol(pin: str | None):
    """OGRETMEN_PIN ortam değişkeni tanımlıysa sınıf listesini değiştirmek PIN ister."""
    beklenen = os.environ.get("OGRETMEN_PIN", "").strip()
    if beklenen and (pin or "").strip() != beklenen:
        raise HTTPException(401, "Öğretmen PIN'i gerekli")


@router.get("/overview")
def ogretmen_ozeti():
    return kurallar.ozet()


@router.post("/suggestions/{oneri_id}")
def oneri_karari(oneri_id: str, body: KararIn):
    sonuc = kurallar.karar_ver(oneri_id, body.karar)
    if not sonuc:
        raise HTTPException(404, "Öneri bulunamadı ya da zaten karar verildi")
    return sonuc


@router.post("/students", status_code=201)
def ogrenci_ekle(body: OgrenciIn, x_ogretmen_pin: str | None = Header(default=None)):
    """Öğretmen sınıfa öğrenci ekler. Skorlar Kısa teşhisle dolar; o zamana kadar 0,5."""
    _pin_kontrol(x_ogretmen_pin)
    if any(o["ad"].casefold() == body.ad.casefold() for o in durum.SINIF.values()):
        raise HTTPException(409, f"Sınıfta zaten {body.ad} adında bir öğrenci var")
    tercih = TercihProfili(
        ilgi_alani=body.ilgi_alani, iletisim=body.iletisim, sade_mod=body.sade_mod
    )
    return ozet(yeni_ogrenci(body.ad, tercih))


@router.patch("/students/{ogrenci_id}")
def ogrenci_adi(ogrenci_id: str, body: AdIn, x_ogretmen_pin: str | None = Header(default=None)):
    _pin_kontrol(x_ogretmen_pin)
    o = ogrenci_getir(ogrenci_id)
    o["ad"] = body.ad
    return ozet(o)


@router.delete("/students/{ogrenci_id}")
def ogrenci_sil(ogrenci_id: str, x_ogretmen_pin: str | None = Header(default=None)):
    """Öğrenciyi sınıftan çıkarır; başkalarının tanıdık arkadaş listesinden de düşer."""
    _pin_kontrol(x_ogretmen_pin)
    ogrenci_getir(ogrenci_id)
    if any(ogrenci_id in s["ogrenciler"] and not s.get("bitti") for s in durum.OTURUMLAR.values()):
        raise HTTPException(409, "Öğrencinin devam eden bir oturumu var; bitince silebilirsiniz")
    if len(durum.SINIF) <= 2:
        raise HTTPException(409, "Sınıfta en az iki öğrenci kalmalı")
    del durum.SINIF[ogrenci_id]
    for o in durum.SINIF.values():
        kp = o["kademeli_program"]
        if ogrenci_id in kp.get("tanidik_akranlar", []):
            kp["tanidik_akranlar"] = [x for x in kp["tanidik_akranlar"] if x != ogrenci_id]
    return {"ok": True, "silinen": ogrenci_id}
