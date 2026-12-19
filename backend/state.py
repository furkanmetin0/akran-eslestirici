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
HAZIRLIK_TURU = load_json("hazirlik_turu.json")
SOHBET_KALIPLARI = load_json("sohbet_kaliplari.json")
YEDEK_PROVALAR = load_json("yedek_provalar.json")
_SINIF_ILK = load_json("sinif.json")

KOPRU_HEDEF = 8

# Demo: sınıfın diğer ikilileri bu hafta 7 taş koydu; Deniz ile Ada'nın taşı köprüyü tamamlar.
# Her taşta anlatan o adımda güçlü (>= 0,75), öğrenen açıklı (< 0,5): sinif.json ile tutarlı.
# (anlatan, öğrenen, adım, kaç gün önce, mola sayısı)
_ILK_TASLAR = [
    ("P2", "P3", "M1", 6, 1),
    ("P5", "P6", "M3", 6, 0),
    ("P1", "P4", "M2", 5, 1),
    ("P3", "P2", "M2", 4, 0),
    ("P6", "P5", "M1", 3, 0),
    ("P4", "P6", "M4", 2, 0),
    ("P3", "P2", "M4", 1, 0),
]
_GECMIS_ILK = load_json("gecmis_oturumlar.json")

# Deniz'in kademeli programa alınışı ve Aşama 1'e geçişi (demo geçmişi).
_ILK_ASAMA_GECMISI = [
    ("P7", None, 0, 12, "ogretmen", "Kademeli programa alındı"),
    ("P7", 0, 1, 8, "oneri", "Keşif ekranını tamamladı; öğrenci hazırım dedi"),
]

SINIF: dict = {}
OTURUMLAR: dict = {}
KOPRU: dict = {}
KARARLAR: dict = {}  # öneri id -> "uygula" | "yok_say" (karar verilmiş öneriler listeden düşer)
KARAR_GECMISI: list = []  # öğretmenin her kararı, sırayla
TERCIH_GECMISI: list = []  # öğrencilerin tercih değişiklikleri
OYNANAN_OYUNLAR: dict = {}  # "P1-P7" -> o ikilinin oynadığı ısınma oyunlarının id'leri
GECMIS: list = []  # biten her oturum (demo geçmişi + bu çalıştırmadakiler), tarih sırasıyla
ASAMA_GECMISI: list = []  # kademeli programdaki her aşama değişikliği
DINLEMEK_ISTEYEN: set = (
    set()
)  # anlatıcı davetini bu tur için "önce dinlemek istiyorum" diye geri çevirenler

# Hazırlık köşesi. Yalnızca sayılar ve tarih tutulur; öğrencinin yazdığı metin saklanmaz.
# HAZIRLIK: ogrenci_id -> {"tur_tamam", "isinma", "kalip", "anlatma", "son"}
# PROVA_OTURUMLARI: "h1" -> prova arkadaşıyla ısınma (ipucu id'leri ve hazır cümleler)
# KALIP_TURLARI: "k1" -> {"ogrenci", "sayildi"}: sohbet kalıbı istasyonunun her açılışı
HAZIRLIK: dict = {}
PROVA_OTURUMLARI: dict = {}
KALIP_TURLARI: dict = {}

# Demo: Deniz Aşama 1'de; Aşama 0'daki hazırlığı geçmişte yapılmış görünür.
_ILK_HAZIRLIK = {"P7": {"tur_tamam": True, "isinma": 2, "kalip": 1, "anlatma": 1, "gun_once": 2}}


def simdi():
    return datetime.now().isoformat(timespec="seconds")


def _gun_once(gun):
    bugun = datetime.now().replace(hour=10, minute=0, second=0, microsecond=0)
    return (bugun - timedelta(days=gun)).isoformat(timespec="seconds")


def _ilk_kopru():
    taslar = [
        {"no": i + 1, "anlatan": anl, "ogrenen": ogr, "adim": adim, "tarih": _gun_once(gun)}
        for i, (anl, ogr, adim, gun, _) in enumerate(_ILK_TASLAR)
    ]
    return {"tas": len(taslar), "hedef": KOPRU_HEDEF, "taslar": taslar}


def _ilk_gecmis():
    """Köprü taşlarını getiren uzman istasyonları + gecmis_oturumlar.json, tarih sırasıyla."""
    kayitlar = [
        {
            "ogrenciler": [anl, ogr],
            "tip": "uzman_istasyonu",
            "adim": adim,
            "anlatan": anl,
            "basarili": True,
            "molalar": {ogr: mola} if mola else {},  # öğrenci id -> o oturumda verdiği mola
            "ayrilan": None,
            "tarih": _gun_once(gun),
            "not": None,
        }
        for anl, ogr, adim, gun, mola in _ILK_TASLAR
    ]
    for g in _GECMIS_ILK:
        k = {
            x: g[x] for x in ("ogrenciler", "tip", "adim", "basarili", "molalar", "ayrilan", "not")
        }
        k["anlatan"] = g["ogrenciler"][0] if g["tip"] == "uzman_istasyonu" else None
        k["tarih"] = _gun_once(g["gun_once"])
        kayitlar.append(k)
    kayitlar.sort(key=lambda k: k["tarih"])
    for i, k in enumerate(kayitlar):
        k["id"] = f"g{i + 1}"
    return kayitlar


def gecmis_ciftleri():
    """Biten oturumların ikilileri, eskiden yeniye: eşleştirmedeki dönüşüm bunu kullanır."""
    return [tuple(k["ogrenciler"]) for k in GECMIS]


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
    GECMIS.clear()
    GECMIS.extend(_ilk_gecmis())
    ASAMA_GECMISI.clear()
    ASAMA_GECMISI.extend(
        {"ogrenci": o, "eski": e, "yeni": y, "zaman": _gun_once(g), "kaynak": k, "gerekce": n}
        for o, e, y, g, k, n in _ILK_ASAMA_GECMISI
    )
    DINLEMEK_ISTEYEN.clear()
    HAZIRLIK.clear()
    HAZIRLIK.update(
        {
            o: {**{k: v for k, v in h.items() if k != "gun_once"}, "son": _gun_once(h["gun_once"])}
            for o, h in _ILK_HAZIRLIK.items()
        }
    )
    PROVA_OTURUMLARI.clear()
    KALIP_TURLARI.clear()
    _ilk_program_kayitlari()
    _girisleri_temizle()


def _girisleri_temizle():
    """Token'lar, resimli şifre hata sayıları ve canlı katman (lobi, mesajlar) da sıfırlanır."""
    from canli import durum
    from kimlik import oturumlar, resimli_sifre

    oturumlar.temizle()
    resimli_sifre.temizle()
    durum.temizle()


def _ilk_program_kayitlari():
    """Demo geçmişine göre: programa giriş onayı, tanıdık akran onayı ve aşama başlangıcı.

    asama_baslangic, öğrencinin şu anki aşamaya geçtiği andan önce biten oturum sayısıdır;
    geçiş koşulları (ogretmen_paneli/gecis.py) bu noktadan sonraki oturumları sayar.
    """
    for k in ASAMA_GECMISI:
        kp = SINIF[k["ogrenci"]]["kademeli_program"]
        if k["eski"] is None:
            kp["onay"] = {"aile": True, "ogrenci": True, "zaman": k["zaman"]}
            if kp.get("tanidik_akranlar"):
                kp["akran_onayi"] = {"akranlar": list(kp["tanidik_akranlar"]), "zaman": k["zaman"]}
        kp["asama_baslangic"] = sum(1 for g in GECMIS if g["tarih"] < k["zaman"])


reset()
