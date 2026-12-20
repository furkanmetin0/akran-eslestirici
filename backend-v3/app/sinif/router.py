from fastapi import APIRouter, HTTPException

from app.cekirdek import durum
from app.cekirdek.yardimci import ogrenci_getir, ozet
from app.eslestirme import motor
from app.sinif.sema import DiagnoseIn, HazirimIn, TercihProfili

router = APIRouter(tags=["sınıf"])


@router.get("/topic")
def topic():
    """Konu, adımlar ve teşhis soruları (doğru cevaplar gizli)."""
    sorular = [{k: v for k, v in q.items() if k != "dogru"} for q in durum.KONU["sorular"]]
    return {**durum.KONU, "sorular": sorular}


@router.get("/class")
def sinif():
    """Sınıftaki tüm profiller, skorlar, açık/güçlü adımlar, aşamalar."""
    return {
        "konu": durum.KONU["ad"],
        "adimlar": durum.KONU["adimlar"],
        "ogrenciler": [ozet(o) for o in durum.SINIF.values()],
    }


@router.get("/students/{ogrenci_id}")
def ogrenci(ogrenci_id: str):
    return ozet(ogrenci_getir(ogrenci_id))


@router.put("/students/{ogrenci_id}/preferences")
def tercih_kaydet(ogrenci_id: str, body: TercihProfili):
    o = ogrenci_getir(ogrenci_id)
    o["tercih_profili"] = body.model_dump()
    return o["tercih_profili"]


@router.put("/students/{ogrenci_id}/ready")
def hazirim(ogrenci_id: str, body: HazirimIn):
    """Öğrencinin "Hazırım" düğmesi (aşama geçişi önerisinin şartlarından biri)."""
    o = ogrenci_getir(ogrenci_id)
    o["katilim"]["hazirim"] = body.hazirim
    return o["katilim"]


@router.post("/diagnose")
def diagnose(body: DiagnoseIn):
    gecersiz = set(body.cevaplar) - {q["id"] for q in durum.KONU["sorular"]}
    if gecersiz:
        raise HTTPException(400, f"Bilinmeyen soru: {sorted(gecersiz)}")
    skorlar = motor.diagnose(durum.KONU["sorular"], body.cevaplar)
    if body.ogrenci_id:
        o = ogrenci_getir(body.ogrenci_id)
    else:
        if not body.ad:
            raise HTTPException(400, "ogrenci_id ya da ad gerekli")
        yeni_id = f"P{len(durum.SINIF) + 1}"
        o = durum.SINIF[yeni_id] = {
            "id": yeni_id,
            "ad": body.ad,
            "skorlar": {},
            "tercih_profili": TercihProfili().model_dump(),
            "kademeli_program": {"aktif": False, "asama": 3, "tanidik_akranlar": []},
            "katilim": {"tamamlanan_oturum": 0, "mola": 0, "erken_ayrilma": 0, "hazirim": False},
        }
    o["skorlar"] = skorlar
    return ozet(o)
