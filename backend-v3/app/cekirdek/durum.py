"""Bellekte tutulan demo durumu.

Veritabanı yok: her başlatmada ve /api/reset ile JSON'dan temiz yüklenir.
"""

import copy
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "data"


def load_json(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


KONU = load_json("konu.json")
ADIM_ADLARI = {a["id"]: a["ad"] for a in KONU["adimlar"]}
ISINMA_OYUNLARI = load_json("isinma_oyunlari.json")
YEDEK_KARTLAR = load_json("yedek_kartlar.json")
PROVA_IPUCLARI = load_json("prova_ipuclari.json")
_SINIF_ILK = load_json("sinif.json")

# Demo: köprüde 7 taş hazır; Deniz ile Ada'nın taşı köprüyü tamamlar.
KOPRU_BASLANGIC = {"tas": 7, "hedef": 8}

SINIF: dict = {}
OTURUMLAR: dict = {}
KOPRU: dict = {}
KARARLAR: dict = {}  # öneri id -> "uygula" | "yok_say"


def reset():
    SINIF.clear()
    SINIF.update({o["id"]: copy.deepcopy(o) for o in _SINIF_ILK})
    OTURUMLAR.clear()
    KOPRU.clear()
    KOPRU.update(KOPRU_BASLANGIC)
    KARARLAR.clear()


reset()
