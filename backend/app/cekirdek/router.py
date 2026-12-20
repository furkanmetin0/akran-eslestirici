from fastapi import APIRouter

from app.cekirdek import durum

router = APIRouter(tags=["sistem"])


@router.get("/health")
def saglik():
    return {"ok": True}


@router.post("/reset")
def reset():
    """Demo öncesi her şeyi başlangıç durumuna döndürür. Her provadan önce çağır."""
    durum.reset()
    return {"ok": True}
