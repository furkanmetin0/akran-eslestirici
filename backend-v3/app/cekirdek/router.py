from fastapi import APIRouter

from app.cekirdek import durum, veritabani

router = APIRouter(tags=["sistem"])


@router.get("/health")
def saglik():
    sonuc = {"ok": True, "veritabani": "supabase" if veritabani.aktif() else "bellek"}
    if neden := veritabani.tani():
        sonuc["veritabani_notu"] = neden
    return sonuc


@router.post("/reset")
def reset():
    """Demo öncesi her şeyi başlangıç durumuna döndürür. Her provadan önce çağır.

    Supabase açıkken öğretmenin eklediği öğrenciler silinmez; yalnızca demo sınıfı başa döner.
    """
    durum.reset(eklenenleri_koru=veritabani.aktif())
    return {"ok": True}
