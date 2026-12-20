"""Aşama 0 provası için geri bildirim: LLM bağlıysa LLM, değilse açık kurallar.

Kişi 2 `llm_prova` içine LLM çağrısını bağlar. Öğrencinin yazdığı metin hiçbir yere kaydedilmez.
"""

from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FutureTimeout
from typing import List

from pydantic import BaseModel, ValidationError

from app.cekirdek import durum

ZAMAN_ASIMI_SN = 8
_havuz = ThreadPoolExecutor(max_workers=2)


class ProvaGeriBildirimi(BaseModel):
    olumlu: str
    oneri: str
    arkadasin_sorabilir: str


def llm_prova(girdi: dict) -> dict:
    """KİŞİ 2: LLM çağrını burada yap; ProvaGeriBildirimi şemasına uyan sözlük döndür.

    girdi: adim, adim_adi, metin, ilgi_alani. Dil kısa, olumlu, somut ve mecazsız olmalı.
    """
    raise NotImplementedError("LLM henüz bağlanmadı")


def kural_geri_bildirimi(adim: str, metin: str) -> dict:
    ipucu = durum.PROVA_IPUCLARI[adim]
    kucuk = metin.lower()
    bulunan: List[str] = [k for k in ipucu["anahtarlar"] if k in kucuk]
    kelime = len(metin.split())
    if bulunan:
        olumlu = f'Açıklamanda "{bulunan[0]}" kelimesini kullandın. Bu, arkadaşına yardım eder.'
    elif kelime >= 5:
        olumlu = "Açıklamanı kendi cümlelerinle yazdın."
    else:
        olumlu = "Başladın. Bu ilk adım."
    if kelime < 8:
        oneri = "Bir örnek ekle. Örneğin bir sayı ile göster."
    elif not bulunan:
        oneri = f'"{ipucu["anahtarlar"][0]}" kelimesini kullanarak bir cümle daha yaz.'
    else:
        oneri = "Açıklaman hazır. İstersen bir örnek daha ekleyebilirsin."
    return {"olumlu": olumlu, "oneri": oneri, "arkadasin_sorabilir": ipucu["soru"]}


def geri_bildirim(girdi: dict):
    """Döner: (geri_bildirim, kaynak). kaynak 'llm' ya da 'kural'."""
    try:
        ham = _havuz.submit(llm_prova, girdi).result(timeout=ZAMAN_ASIMI_SN)
        return ProvaGeriBildirimi.model_validate(ham).model_dump(), "llm"
    except (FutureTimeout, ValidationError, NotImplementedError, Exception):
        return kural_geri_bildirimi(girdi["adim"], girdi["metin"]), "kural"
