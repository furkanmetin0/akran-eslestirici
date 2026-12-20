from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.cekirdek import durum
from app.cekirdek.yardimci import ogrenci_getir
from app.eslestirme import motor
from app.yapay_zeka import kart as yz

router = APIRouter(tags=["yapay zekâ"])


class KartIn(BaseModel):
    ogrenci_a: str
    ogrenci_b: str


@router.post("/bridge-card")
def kopru_karti(body: KartIn):
    """LLM'den diyalog kartı ve ortak görev.

    8 sn'de geçerli yanıt yoksa yedek kart. kaynak: llm | yedek.
    """
    A, B = ogrenci_getir(body.ogrenci_a), ogrenci_getir(body.ogrenci_b)
    _, a_og, b_og = motor.cift_skoru(A, B)
    odak = motor.odak_sec(A, B, a_og, b_og)
    if not odak:
        raise HTTPException(409, "Bu ikili için öğretilecek adım yok")
    anl = durum.SINIF[odak["anlatan"]]
    kart, kaynak = yz.kopru_karti(
        {
            "anlatan": odak["anlatan"],
            "ogrenen": odak["ogrenen"],
            "adim": odak["adim"],
            "adim_adi": durum.ADIM_ADLARI[odak["adim"]],
            "ilgi_alani": anl["tercih_profili"]["ilgi_alani"],
            "iletisim": anl["tercih_profili"]["iletisim"],
            "sade_mod": anl["tercih_profili"]["sade_mod"],
        }
    )
    return {"odak": odak, "kart": kart, "kaynak": kaynak}
