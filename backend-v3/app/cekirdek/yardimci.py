"""Modüllerin ortak kullandığı küçük yardımcılar."""

from fastapi import HTTPException

from app.cekirdek import durum
from app.eslestirme import motor


def ogrenci_getir(ogrenci_id: str) -> dict:
    if ogrenci_id not in durum.SINIF:
        raise HTTPException(404, f"Öğrenci bulunamadı: {ogrenci_id}")
    return durum.SINIF[ogrenci_id]


def ozet(o: dict) -> dict:
    return {
        **o,
        "aciklar": sorted(motor.gaps(o["skorlar"])),
        "gucluler": sorted(motor.strengths(o["skorlar"])),
    }
