from fastapi import APIRouter

from app.cekirdek import durum, veritabani

router = APIRouter(tags=["sistem"])


@router.get("/health")
def saglik():
    return {"ok": True, "veritabani": "supabase" if veritabani.aktif() else "bellek"}


@router.post("/reset")
def reset():
    """Demo öncesi her şeyi başlangıç durumuna döndürür. Her provadan önce çağır.

    Supabase açıkken öğretmenin eklediği öğrenciler silinmez; yalnızca demo sınıfı başa döner.
    """
    durum.reset(eklenenleri_koru=veritabani.aktif())
    return {"ok": True}
