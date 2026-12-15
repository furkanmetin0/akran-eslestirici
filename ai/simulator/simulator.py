"""Sentetik öğrenci simülatörü.

Gerçek öğrenci verisi olmadan eşleştirme yöntemlerini karşılaştırmak için
farklı kavrayış profillerine sahip sahte öğrenciler üretir.

Çalıştırma (repo kökünden):
    python ai/simulator/simulator.py --ogrenci 60 --tohum 1
"""

from __future__ import annotations

import argparse
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))

from app.services.eslestirme import Yontem, eslestir  # noqa: E402
from app.services.kavrayis import Cevap, kavrayis_guncelle  # noqa: E402

ADIMLAR = ["kuvvet", "toplam", "carpim", "bolum", "zincir", "trig"]


def ogrenci_uret(n: int, rng: random.Random) -> dict[str, dict[str, bool]]:
    """Her öğrenci için gizli 'gerçek' kavrayış: her adımı biliyor mu bilmiyor mu."""
    return {
        f"o{i:03d}": {adim: rng.random() < rng.uniform(0.3, 0.8) for adim in ADIMLAR}
        for i in range(n)
    }


def on_test(gercek: dict[str, dict[str, bool]], soru_sayisi: int, rng: random.Random) -> list[Cevap]:
    """Kayma %10, tahmin %20 ile sahte ön test cevapları üretir."""
    cevaplar = []
    for ogr, bilgi in gercek.items():
        for adim, biliyor in bilgi.items():
            for _ in range(soru_sayisi):
                dogru = rng.random() > 0.1 if biliyor else rng.random() < 0.2
                cevaplar.append(Cevap(ogr, adim, dogru))
    return cevaplar


def gercek_alisveris(gercek, e) -> bool:
    """Eşleşmede iki yönlü gerçek bir öğretme fırsatı var mı?"""
    a, b = gercek[e.ogrenci_a], gercek[e.ogrenci_b]
    return (a[e.a_anlatir] and not b[e.a_anlatir]) and (b[e.b_anlatir] and not a[e.b_anlatir])


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--ogrenci", type=int, default=60)
    p.add_argument("--soru", type=int, default=2, help="adım başına soru sayısı")
    p.add_argument("--tohum", type=int, default=1)
    args = p.parse_args()

    rng = random.Random(args.tohum)
    gercek = ogrenci_uret(args.ogrenci, rng)
    harita = kavrayis_guncelle(on_test(gercek, args.soru, rng), ADIMLAR)

    print(f"{args.ogrenci} öğrenci, adım başına {args.soru} soru")
    print(f"{'yöntem':<14}{'eşleşen':>9}{'iki yönlü gerçek alışveriş':>30}")
    for yontem in Yontem:
        sonuc = eslestir(harita, yontem, tohum=args.tohum)
        iyi = sum(gercek_alisveris(gercek, e) for e in sonuc.eslesmeler)
        eslesen = 2 * len(sonuc.eslesmeler)
        oran = iyi / len(sonuc.eslesmeler) if sonuc.eslesmeler else 0
        print(f"{yontem.value:<14}{eslesen:>9}{oran:>29.0%}")


if __name__ == "__main__":
    main()
