from fastapi import APIRouter

from app.cekirdek import durum, veritabani
from app.yapay_zeka import gemini

router = APIRouter(tags=["sistem"])


@router.get("/health")
def saglik():
    sonuc = {
        "ok": True,
        "veritabani": "supabase" if veritabani.aktif() else "bellek",
        # Anahtarın kendisi asla gösterilmez; yalnızca tanımlı olup olmadığı.
        "yapay_zeka": f"gemini ({gemini.model_adi()})"
        if gemini.etkin()
        else "kapalı (yedek kartlar)",
    }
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
