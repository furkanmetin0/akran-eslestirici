from typing import Optional

from fastapi import APIRouter, HTTPException

from app.cekirdek import durum
from app.cekirdek.yardimci import ogrenci_getir
from app.oturum import servis
from app.oturum.sema import HamleIn, OturumIn

router = APIRouter(prefix="/sessions", tags=["oturum"])


def _oturum(oturum_id):
    if oturum_id not in durum.OTURUMLAR:
        raise HTTPException(404, f"Oturum bulunamadı: {oturum_id}")
    return durum.OTURUMLAR[oturum_id]


@router.post("")
def oturum_ac(body: OturumIn):
    """Bir ikili için oturum açar.

    Tip boşsa: kademeli öğrenci aşama 1'deyse ısınma, değilse uzman istasyonu.
    """
    ogrenci_getir(body.ogrenci_a), ogrenci_getir(body.ogrenci_b)
    try:
        o = servis.olustur(body.ogrenci_a, body.ogrenci_b, body.tip)
    except servis.HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    return servis.gorunum(o)


@router.get("/{oturum_id}")
def oturum_durumu(oturum_id: str, ogrenci: Optional[str] = None):
    """Arayüz bunu saniyede bir yoklar. ogrenci verilirse yalnızca o öğrencinin ipuçları eklenir."""
    g = servis.gorunum(_oturum(oturum_id))
    if "ipuclari" in g:
        g["benim_ipuclarim"] = g["ipuclari"].get(ogrenci, []) if ogrenci else []
        del g["ipuclari"]
    return g


@router.post("/{oturum_id}")
def oturum_hamle(oturum_id: str, body: HamleIn):
    o = _oturum(oturum_id)
    try:
        ek = servis.hamle(o, body.ogrenci, body.tur, body.deger)
    except servis.HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    g = servis.gorunum(o)
    g.pop("ipuclari", None)
    return {**g, **ek}
