"""API giriş modelleri. Tanı, duygu durumu ya da kişilik alanı bilerek yoktur."""

from typing import Dict, Literal, Optional, Union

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


class MatchIn(BaseModel):
    ogrenci_id: Optional[str] = None  # verilirse yalnızca o öğrencinin olası çiftleri döner


class OturumIn(BaseModel):
    ogrenci_a: str
    ogrenci_b: str
    tip: Optional[Literal["isinma", "uzman_istasyonu"]] = None  # boşsa aşamaya göre seçilir


class HamleIn(BaseModel):
    ogrenci: str
    tur: Literal[
        "ipucu_paylas", "hazir_cumle", "sira_gec", "aciklama", "anlama_kontrolu", "mola", "devam"
    ]
    deger: Optional[Union[str, int]] = None


class KartIn(BaseModel):
    ogrenci_a: str
    ogrenci_b: str


class KararIn(BaseModel):
    karar: Literal["uygula", "yok_say"]


class HazirimIn(BaseModel):
    hazirim: bool = True
