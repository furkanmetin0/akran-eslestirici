"""Bellekte tutulan demo durumu.

Veritabanı yok: her başlatmada ve /api/reset ile JSON'dan temiz yüklenir.
Öğrencilerin kişisel verisi repoya girmez; buradaki sınıf hayalidir.
"""

import copy
import json
from datetime import datetime, timedelta
from pathlib import Path

DATA = Path(__file__).parent / "data"


def load_json(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


KONU = load_json("konu.json")
ADIM_ADLARI = {a["id"]: a["ad"] for a in KONU["adimlar"]}
ISINMA_OYUNLARI = load_json("isinma_oyunlari.json")
ORTAK_GOREVLER = load_json("ortak_gorevler.json")
YEDEK_KARTLAR = load_json("yedek_kartlar.json")
_SINIF_ILK = load_json("sinif.json")

KOPRU_HEDEF = 8

# Demo: sınıfın diğer ikilileri bu hafta 7 taş koydu; Deniz ile Ada'nın taşı köprüyü tamamlar.
# Her taşta anlatan o adımda güçlü (>= 0,75), öğrenen açıklı (< 0,5): sinif.json ile tutarlı.
_ILK_TASLAR = [
    ("P2", "P3", "M1", 6),
    ("P5", "P6", "M3", 6),
    ("P1", "P4", "M2", 5),
    ("P3", "P2", "M2", 4),
    ("P6", "P5", "M1", 3),
    ("P4", "P6", "M4", 2),
    ("P3", "P2", "M4", 1),
]

SINIF: dict = {}
OTURUMLAR: dict = {}
KOPRU: dict = {}
KARARLAR: dict = {}  # öneri id -> "uygula" | "yok_say" (karar verilmiş öneriler listeden düşer)
KARAR_GECMISI: list = []  # öğretmenin her kararı, sırayla
TERCIH_GECMISI: list = []  # öğrencilerin tercih değişiklikleri
OYNANAN_OYUNLAR: dict = {}  # "P1-P7" -> o ikilinin oynadığı ısınma oyunlarının id'leri


def simdi():
    return datetime.now().isoformat(timespec="seconds")


def _ilk_kopru():
    bugun = datetime.now().replace(hour=10, minute=0, second=0, microsecond=0)
    taslar = [
        {
            "no": i + 1,
            "anlatan": anl,
            "ogrenen": ogr,
            "adim": adim,
            "tarih": (bugun - timedelta(days=gun)).isoformat(timespec="seconds"),
        }
        for i, (anl, ogr, adim, gun) in enumerate(_ILK_TASLAR)
    ]
    return {"tas": len(taslar), "hedef": KOPRU_HEDEF, "taslar": taslar}


def reset():
    SINIF.clear()
    SINIF.update({o["id"]: copy.deepcopy(o) for o in _SINIF_ILK})
    OTURUMLAR.clear()
    KOPRU.clear()
    KOPRU.update(_ilk_kopru())
    KARARLAR.clear()
    KARAR_GECMISI.clear()
    TERCIH_GECMISI.clear()
    OYNANAN_OYUNLAR.clear()


reset()
