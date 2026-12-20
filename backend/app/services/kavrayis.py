"""Adım düzeyinde kavrayış haritası (Bayesian Knowledge Tracing).

B–C sözleşmesi: sunucu yalnızca `kavrayis_guncelle` fonksiyonunu çağırır.
İmza değişecekse önce ekipte konuşulur, sonra testler güncellenir.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Cevap:
    """Bir öğrencinin bir adıma ait tek bir soruya verdiği cevap."""

    ogrenci_id: str
    adim: str
    dogru: bool


@dataclass(frozen=True)
class BKTParametreleri:
    """Standart BKT parametreleri. Pilot öncesi simülatörle ayarlanacak."""

    p_baslangic: float = 0.3  # öğrencinin adımı baştan bilme olasılığı
    p_ogrenme: float = 0.1  # bir sorudan sonra adımı öğrenme olasılığı
    p_kayma: float = 0.1  # bildiği hâlde yanlış yapma olasılığı
    p_tahmin: float = 0.2  # bilmediği hâlde doğru tahmin etme olasılığı


# ogrenci_id -> adim -> kavrama olasılığı (0..1)
Harita = dict[str, dict[str, float]]


def _bkt_adim(p: float, dogru: bool, prm: BKTParametreleri) -> float:
    """Tek bir gözlemden sonra kavrama olasılığını günceller."""
    if dogru:
        pay = p * (1 - prm.p_kayma)
        payda = pay + (1 - p) * prm.p_tahmin
    else:
        pay = p * prm.p_kayma
        payda = pay + (1 - p) * (1 - prm.p_tahmin)
    sonsal = pay / payda if payda > 0 else p
    return sonsal + (1 - sonsal) * prm.p_ogrenme


def kavrayis_guncelle(
    cevaplar: list[Cevap],
    adimlar: list[str],
    on_kosullar: dict[str, list[str]] | None = None,
    prm: BKTParametreleri | None = None,
) -> Harita:
    """Cevaplardan her öğrenci ve adım için kavrama olasılığını hesaplar.

    Hiç sorusu çözülmemiş adımlar için tahmin, ön koşul adımlarından gelir:
    öğrenci bir ön koşulu kavramamışsa üstündeki adımı da kavramamış sayılır.
    """
    prm = prm or BKTParametreleri()
    on_kosullar = on_kosullar or {}

    gozlenen: Harita = {}
    for c in cevaplar:
        ogr = gozlenen.setdefault(c.ogrenci_id, {})
        ogr[c.adim] = _bkt_adim(ogr.get(c.adim, prm.p_baslangic), c.dogru, prm)

    harita: Harita = {}
    for ogrenci_id, gozlem in gozlenen.items():
        sonuc: dict[str, float] = {}
        for adim in adimlar:  # adimlar ön koşul sırasına göre verilmeli
            if adim in gozlem:
                sonuc[adim] = gozlem[adim]
                continue
            onceki = [sonuc[o] for o in on_kosullar.get(adim, []) if o in sonuc]
            sonuc[adim] = min([prm.p_baslangic, *onceki])
        harita[ogrenci_id] = sonuc
    return harita
