from typing import Literal

from pydantic import BaseModel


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
        "anlama_kontrolu",
        "mola",
        "devam",
        "ipucu_iste",
    ]
    deger: str | int | None = None
