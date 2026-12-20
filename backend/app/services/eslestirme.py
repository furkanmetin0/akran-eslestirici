"""Karşılıklı tamamlayıcılık eşleştirmesi ve iki karşılaştırma yöntemi.

B–C sözleşmesi: sunucu yalnızca `eslestir` fonksiyonunu çağırır.

Tamamlayıcılık puanı:
    T(A, B) = min( max_k pA[k] * (1 - pB[k]),  max_m pB[m] * (1 - pA[m]) )
Yani A'nın B'ye öğretebileceği ile B'nin A'ya öğretebileceğinin küçük olanı.
Yalnızca iki yönlü alışverişi olan çiftler yüksek puan alır.
"""

from __future__ import annotations

import random
from dataclasses import dataclass
from enum import StrEnum

import networkx as nx

from app.services.kavrayis import Harita


class Yontem(StrEnum):
    TAMAMLAYICI = "tamamlayici"  # yapay zekâ ile karşılıklı eşleşme
    RASTGELE = "rastgele"  # kontrol grubu 1
    GUCLU_ZAYIF = "guclu_zayif"  # kontrol grubu 2


@dataclass(frozen=True)
class Eslesme:
    ogrenci_a: str
    ogrenci_b: str
    a_anlatir: str  # A'nın B'ye anlatacağı adım
    b_anlatir: str  # B'nin A'ya anlatacağı adım
    puan: float


@dataclass(frozen=True)
class EslestirmeSonucu:
    eslesmeler: list[Eslesme]
    eslesmeyenler: list[str]  # üçlü gruba veya asistan masasına yönlendirilecekler


def _en_iyi_adim(anlatan: dict[str, float], dinleyen: dict[str, float]) -> tuple[str, float]:
    adim = max(anlatan, key=lambda k: anlatan[k] * (1 - dinleyen.get(k, 0.0)))
    return adim, anlatan[adim] * (1 - dinleyen.get(adim, 0.0))


def tamamlayicilik(pa: dict[str, float], pb: dict[str, float]) -> tuple[float, str, str]:
    """İki öğrencinin tamamlayıcılık puanını ve anlatacakları adımları döndürür."""
    a_adim, a_deger = _en_iyi_adim(pa, pb)
    b_adim, b_deger = _en_iyi_adim(pb, pa)
    return min(a_deger, b_deger), a_adim, b_adim


def _eslesme(harita: Harita, a: str, b: str) -> Eslesme:
    puan, a_adim, b_adim = tamamlayicilik(harita[a], harita[b])
    return Eslesme(a, b, a_adim, b_adim, round(puan, 4))


def eslestir(
    harita: Harita,
    yontem: Yontem = Yontem.TAMAMLAYICI,
    esik: float = 0.15,
    tohum: int | None = None,
) -> EslestirmeSonucu:
    """Sınıfı ikililere ayırır.

    `esik`: tamamlayıcı yöntemde bu puanın altındaki çiftler kurulmaz;
    o öğrenciler `eslesmeyenler` listesine düşer.
    """
    ogrenciler = sorted(harita)

    if yontem is Yontem.TAMAMLAYICI:
        g = nx.Graph()
        g.add_nodes_from(ogrenciler)
        for i, a in enumerate(ogrenciler):
            for b in ogrenciler[i + 1 :]:
                puan, _, _ = tamamlayicilik(harita[a], harita[b])
                if puan >= esik:
                    g.add_edge(a, b, weight=puan)
        ciftler = [tuple(sorted(c)) for c in nx.max_weight_matching(g)]
    elif yontem is Yontem.RASTGELE:
        karisik = ogrenciler[:]
        random.Random(tohum).shuffle(karisik)
        ciftler = list(zip(karisik[::2], karisik[1::2], strict=False))
    else:  # GUCLU_ZAYIF: ortalaması en yüksek olan en düşükle
        sirali = sorted(ogrenciler, key=lambda o: -sum(harita[o].values()) / len(harita[o]))
        yari = len(sirali) // 2
        ciftler = list(zip(sirali[:yari], reversed(sirali[-yari:]), strict=False)) if yari else []

    eslesmeler = sorted((_eslesme(harita, a, b) for a, b in ciftler), key=lambda e: -e.puan)
    eslesen = {o for e in eslesmeler for o in (e.ogrenci_a, e.ogrenci_b)}
    return EslestirmeSonucu(eslesmeler, [o for o in ogrenciler if o not in eslesen])
