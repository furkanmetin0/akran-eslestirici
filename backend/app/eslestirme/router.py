from typing import Optional

from fastapi import APIRouter, HTTPException

from app.cekirdek import durum
from app.cekirdek.yardimci import ogrenci_getir
from app.eslestirme import motor
from app.eslestirme.sema import MatchIn, TanidikAkranIn

router = APIRouter(tags=["eşleştirme"])


@router.post("/match")
def match(body: Optional[MatchIn] = None):
    """ogrenci_id yoksa sınıfı bire bir eşleştirir; varsa o öğrencinin olası çiftlerini sıralar."""
    body = body or MatchIn()
    ogrenciler = list(durum.SINIF.values())
    if body.ogrenci_id:
        ogrenci_getir(body.ogrenci_id)
        return {
            "ciftler": motor.tum_ciftler(ogrenciler, durum.ADIM_ADLARI, body.ogrenci_id),
            "eslesmeyen": [],
        }
    return motor.sinif_eslestir(ogrenciler, durum.ADIM_ADLARI)


@router.get("/match/rules")
def kurallar():
    """Eşleştirmenin açık kuralları: arayüz ve sunum bunları olduğu gibi gösterebilir."""
    return {
        "acik_esigi": motor.GAP,
        "guclu_esigi": motor.STRENGTH,
        "karsilikli_bonus": motor.KARSILIKLI_BONUS,
        "anlatici_bonus": motor.ANLATICI_BONUS,
        "kurallar": [
            "Bir öğrencinin açık adımında güçlü olan akran onunla eşleşir.",
            "İki yönlü çiftler öne alınır: ikisi de hem öğrenir hem öğretir.",
            "Kademeli programdaki öğrenci aşama 1-2'de yalnızca tanıdık akranlarıyla eşleşir.",
            "Kademeli öğrencinin öğretebildiği çift öne alınır; o anlatıcı olur.",
            "Tek kalan öğrenci bir ikiliye üçüncü kişi (kontrol eden) olarak katılır.",
        ],
    }


@router.put("/students/{ogrenci_id}/familiar-peers")
def tanidik_akranlar(ogrenci_id: str, body: TanidikAkranIn):
    """Öğretmen kademeli programı açar/kapatır ve tanıdık akran grubunu belirler."""
    o = ogrenci_getir(ogrenci_id)
    for p in body.tanidik_akranlar:
        if p == ogrenci_id:
            raise HTTPException(400, "Öğrenci kendi tanıdık akranı olamaz")
        ogrenci_getir(p)
    kp = o["kademeli_program"]
    kp["aktif"] = body.aktif
    kp["tanidik_akranlar"] = body.tanidik_akranlar
    if body.aktif and kp["asama"] >= 3:
        kp["asama"] = 0
    return kp
