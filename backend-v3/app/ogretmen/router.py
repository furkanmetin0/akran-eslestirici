from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.ogretmen import kurallar

router = APIRouter(prefix="/teacher", tags=["öğretmen"])


class KararIn(BaseModel):
    karar: Literal["uygula", "yok_say"]


@router.get("/overview")
def ogretmen_ozeti():
    return kurallar.ozet()


@router.post("/suggestions/{oneri_id}")
def oneri_karari(oneri_id: str, body: KararIn):
    sonuc = kurallar.karar_ver(oneri_id, body.karar)
    if not sonuc:
        raise HTTPException(404, "Öneri bulunamadı ya da zaten karar verildi")
    return sonuc
