"""API giriş modelleri. Tanı, duygu durumu ya da kişilik alanı bilerek yoktur."""

from typing import Literal

from pydantic import BaseModel

IlgiAlani = Literal["trenler", "uzay", "hayvanlar", "blok_dunyasi"]
Iletisim = Literal["yazili", "hazir_cumle", "emoji", "sozlu"]


class TercihProfili(BaseModel):
    sade_mod: bool = False
    yapilandirilmis_sohbet: bool = True
    iletisim: Iletisim = "yazili"
    ilgi_alani: IlgiAlani = "trenler"


class DiagnoseIn(BaseModel):
    cevaplar: dict[str, int]
    ogrenci_id: str | None = None  # verilirse o öğrencinin skorları güncellenir
    ad: str | None = None  # ogrenci_id yoksa yeni öğrenci açılır


class MatchIn(BaseModel):
    ogrenci_id: str | None = None  # verilirse yalnızca o öğrencinin olası çiftleri döner


class OturumIn(BaseModel):
    ogrenci_a: str
    ogrenci_b: str
    tip: Literal["isinma", "uzman_istasyonu"] | None = None  # boşsa aşamaya göre seçilir


class HamleIn(BaseModel):
    ogrenci: str
    tur: Literal[
        "ipucu_paylas",
        "hazir_cumle",
        "sira_gec",
        "aciklama",
        "ortak_gorev",
        "anlama_kontrolu",
        "mola",
        "devam",
        "ayril",
    ]
    deger: str | int | None = None


class KartIn(BaseModel):
    ogrenci_a: str
    ogrenci_b: str


class KararIn(BaseModel):
    karar: Literal["uygula", "yok_say"]
    gerekce: str | None = None  # öğretmenin isteğe bağlı kısa notu
    yeni_arkadas: str | None = None  # Aşama 2 → 3: öğretmenin seçtiği ilk yeni arkadaş


class HazirimIn(BaseModel):
    hazirim: bool = True
