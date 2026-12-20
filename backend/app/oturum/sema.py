from typing import Literal, Optional, Union

from pydantic import BaseModel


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
