"""Sınıf ve öğrenci şemaları. Tanı, duygu durumu ya da kişilik alanı bilerek yoktur."""

from typing import Dict, Literal, Optional

from pydantic import BaseModel

IlgiAlani = Literal["trenler", "uzay", "hayvanlar", "blok_dunyasi"]
Iletisim = Literal["yazili", "hazir_cumle", "emoji", "sozlu"]


class TercihProfili(BaseModel):
    sade_mod: bool = False
    yapilandirilmis_sohbet: bool = True
    iletisim: Iletisim = "yazili"
    ilgi_alani: IlgiAlani = "trenler"


class DiagnoseIn(BaseModel):
    cevaplar: Dict[str, int]
    ogrenci_id: Optional[str] = None  # verilirse o öğrencinin skorları güncellenir
    ad: Optional[str] = None  # ogrenci_id yoksa yeni öğrenci açılır


class HazirimIn(BaseModel):
    hazirim: bool = True
