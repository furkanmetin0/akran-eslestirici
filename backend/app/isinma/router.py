from typing import Optional

from fastapi import APIRouter, HTTPException

from app.cekirdek.yardimci import ogrenci_getir
from app.isinma import servis
from app.isinma.sema import AsamaIn, CheckinIn, ProvaIn
from app.sinif.sema import IlgiAlani

router = APIRouter(prefix="/warmup", tags=["ısınma ve alıştırma"])


@router.get("/stages")
def asamalar():
    """Dört aşamalı köprünün sabit tanımı."""
    return servis.ASAMALAR


@router.get("/peer-guide")
def akran_rehberi():
    """Tüm sınıfa gösterilen "İyi anlatıcı, iyi dinleyici" kartı."""
    return servis.AKRAN_REHBERI


@router.get("/games")
def oyunlar(tema: Optional[IlgiAlani] = None):
    """Yarım harita oyunları (cevaplar ve ipuçları gizli; ipuçları oturumda dağıtılır)."""
    return servis.oyunlar(tema)


@router.post("/checkin")
def checkin(body: CheckinIn):
    """Emoji check-in. İsimsizdir ve kaydedilmez; nazik bir yanıt ve destek önerisi döner."""
    return servis.checkin(body.duygu)


@router.post("/rehearsal")
def prova(body: ProvaIn):
    """Aşama 0: öğrenci güçlü adımını yazarak anlatır, kısa ve olumlu geri bildirim alır."""
    return servis.prova_yap(ogrenci_getir(body.ogrenci_id), body.adim, body.metin)


@router.get("/{ogrenci_id}/roadmap")
def yol_haritasi(ogrenci_id: str):
    return servis.yol_haritasi(ogrenci_getir(ogrenci_id))


@router.get("/{ogrenci_id}/today")
def bugun(ogrenci_id: str):
    """Bugün ne olacak kartı: kiminle, ne yapılacak, kaç dakika, nasıl biter."""
    return servis.bugun_ne_olacak(ogrenci_getir(ogrenci_id))


@router.put("/{ogrenci_id}/stage")
def asama(ogrenci_id: str, body: AsamaIn):
    """Öğrenci önceki aşamaya dönebilir. İleri geçiş öğretmen onayıyla olur."""
    try:
        return servis.asama_degistir(ogrenci_getir(ogrenci_id), body.asama)
    except ValueError as e:
        raise HTTPException(409, str(e)) from e
