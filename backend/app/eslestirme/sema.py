from typing import List, Optional

from pydantic import BaseModel, Field


class MatchIn(BaseModel):
    ogrenci_id: Optional[str] = None  # verilirse yalnızca o öğrencinin olası çiftleri döner


class TanidikAkranIn(BaseModel):
    """Öğretmen, kademeli programdaki öğrencinin 2-3 kişilik tanıdık akran grubunu belirler."""

    aktif: bool = True
    tanidik_akranlar: List[str] = Field(default_factory=list, max_length=3)
