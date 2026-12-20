from typing import Literal

from pydantic import BaseModel, Field

Duygu = Literal["iyi", "sakin", "yorgun", "endiseli", "bilmiyorum"]


class CheckinIn(BaseModel):
    """Bilerek öğrenci kimliği almaz: yanıt isimsizdir ve hiçbir yere kaydedilmez."""

    duygu: Duygu


class ProvaIn(BaseModel):
    ogrenci_id: str
    adim: Literal["M1", "M2", "M3", "M4"]
    metin: str = Field(min_length=1, max_length=1000)


class AsamaIn(BaseModel):
    asama: int = Field(ge=0, le=3)
