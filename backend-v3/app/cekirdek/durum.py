"""Uygulamanın çalışan durumu.

Her başlatmada JSON'daki demo sınıfıyla açılır. Supabase ayarlıysa (app/cekirdek/veritabani.py)
öğrenciler ve köprü oradan yüklenir ve her değişiklik oraya yazılır.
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


def reset(eklenenleri_koru: bool = False):
    """Demo sınıfını başa döndürür. eklenenleri_koru: öğretmenin eklediği öğrenciler kalır."""
    eklenenler = [o for o in SINIF.values() if o.get("ogretmen_ekledi")] if eklenenleri_koru else []
    SINIF.clear()
    SINIF.update({o["id"]: copy.deepcopy(o) for o in _SINIF_ILK})
    SINIF.update({o["id"]: o for o in eklenenler})
    OTURUMLAR.clear()
    KOPRU.clear()
    KOPRU.update(KOPRU_BASLANGIC)
    KARARLAR.clear()


def yeni_ogrenci_id() -> str:
    """P1, P2... sırasındaki ilk boş numara değil, en büyüğün bir fazlası (silinen geri gelmez)."""
    sayilar = [int(i[1:]) for i in SINIF if i[:1] == "P" and i[1:].isdigit()]
    return f"P{max(sayilar, default=0) + 1}"


reset()
