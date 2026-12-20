"""Köprü kartı: LLM'den gelir, olmazsa yedek kart.

Kişi 2 kendi LLM çağrısını `llm_kart` içine bağlar.
"""

import random
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FutureTimeout
from typing import List, Literal

from pydantic import BaseModel, ValidationError, model_validator

from app.cekirdek import durum

ZAMAN_ASIMI_SN = 8
_havuz = ThreadPoolExecutor(max_workers=4)


class Hamle(BaseModel):
    kim: Literal["anlatan", "ogrenen"]
    metin: str


class Soru(BaseModel):
    soru: str
    secenekler: List[str]
    dogru: int
    ipucu: str = ""

    @model_validator(mode="after")
    def dogru_aralikta(self):
        if not 0 <= self.dogru < len(self.secenekler):
            raise ValueError("dogru, secenekler içinde olmalı")
        return self


class KopruKarti(BaseModel):
    diyalog: List[Hamle]
    hazir_cumleler: List[str]
    ortak_gorev: Soru
    anlama_kontrolu: Soru
    akran_ipucu: str = ""


def llm_kart(girdi: dict) -> dict:
    """KİŞİ 2: LLM çağrını burada yap ve KopruKarti şemasına uyan bir sözlük döndür.
    girdi: anlatan, ogrenen, adim, adim_adi, ilgi_alani, iletisim, sade_mod.
    Bağlanana kadar hata verir ve yedek kart kullanılır."""
    raise NotImplementedError("LLM henüz bağlanmadı")


def _yedek(girdi):
    ozel = durum.YEDEK_KARTLAR.get(f"{girdi['anlatan']}-{girdi['ogrenen']}-{girdi['adim']}")
    if ozel:  # demo ikilisinin kartı sabit kalır
        return KopruKarti.model_validate(ozel).model_dump()
    kart = dict(durum.YEDEK_KARTLAR[girdi["adim"]])
    havuz = kart.pop("havuz", {})
    # Soru havuzundan rastgele seç: aynı adım her seferinde aynı soruyu sormasın.
    for alan in ("anlama_kontrolu", "ortak_gorev"):
        kart[alan] = random.choice([kart[alan], *havuz.get(alan, [])])
    return KopruKarti.model_validate(kart).model_dump()


def kopru_karti(girdi: dict):
    """Döner: (kart, kaynak). kaynak 'llm' ya da 'yedek'. 8 sn içinde geçerli yanıt yoksa yedek."""
    try:
        ham = _havuz.submit(llm_kart, girdi).result(timeout=ZAMAN_ASIMI_SN)
        return KopruKarti.model_validate(ham).model_dump(), "llm"
    except (FutureTimeout, ValidationError, NotImplementedError, Exception):
        return _yedek(girdi), "yedek"
