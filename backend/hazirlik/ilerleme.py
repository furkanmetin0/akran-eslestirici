"""Hazırlık köşesindeki ilerleme: yalnızca sayılar ve tarih.

Öğrencinin yazdığı hiçbir metin burada tutulmaz. Sayılar öğrenciye karşılaştırma olarak
gösterilmez; öğrenci yalnızca hangi istasyonu denediğini görür.
"""

import engine
import state

PROVA_ACIKLAMASI = (
    "Prova arkadaşı bir bilgisayar programıdır; gerçek bir arkadaş değildir. "
    "Burada yaptıkların yalnızca alıştırmadır."
)

ISTASYONLAR = [
    {
        "id": "tur",
        "ad": "Uygulamayı tanı",
        "aciklama": "Düğmeleri deneme ekranında tek tek dene. Hiçbir şey değişmez.",
        "sure_dk": 3,
        "alan": "tur_tamam",
    },
    {
        "id": "isinma",
        "ad": "Isınma provası",
        "aciklama": "Prova arkadaşıyla Yarım harita oyna. İpuçlarını sırayla paylaşın.",
        "sure_dk": 3,
        "alan": "isinma",
    },
    {
        "id": "kaliplar",
        "ad": "Sohbet kalıpları",
        "aciklama": "Kısa durumlarda ne diyebileceğini seç.",
        "sure_dk": 2,
        "alan": "kalip",
    },
    {
        "id": "anlatma",
        "ad": "Anlatma provası",
        "aciklama": "Bildiğin bir adımı birkaç cümleyle yaz. Kısa bir geri bildirim gelir.",
        "sure_dk": 3,
        "alan": "anlatma",
    },
]


def kayit(ogrenci_id):
    """Öğrencinin hazırlık kaydı; yoksa boş bir kayıt açar."""
    return state.HAZIRLIK.setdefault(
        ogrenci_id, {"tur_tamam": False, "isinma": 0, "kalip": 0, "anlatma": 0, "son": None}
    )


def sayilar(ogrenci_id):
    """Öğretmen kartı ve geçiş koşulları için: kayıt açmadan okur."""
    h = state.HAZIRLIK.get(ogrenci_id) or {}
    return {
        "tur_tamam": bool(h.get("tur_tamam")),
        "isinma": h.get("isinma", 0),
        "kalip": h.get("kalip", 0),
        "anlatma": h.get("anlatma", 0),
        "son": h.get("son"),
    }


def arttir(ogrenci_id, alan):
    h = kayit(ogrenci_id)
    h[alan] += 1
    h["son"] = state.simdi()


def tur_tamamla(ogrenci_id):
    h = kayit(ogrenci_id)
    h["tur_tamam"] = True
    h["son"] = state.simdi()


def oneriliyor(ogrenci_id):
    """Panel kademeli programdaki Aşama 0-1 öğrencisine önerilir (herkese açıktır)."""
    return engine.kademeli(state.SINIF[ogrenci_id]) and (
        state.SINIF[ogrenci_id]["kademeli_program"]["asama"] <= 1
    )


def ozet(ogrenci_id):
    """Panelin üst kısmı: dört istasyon, hangilerinin denendiği ve sıradaki önerim."""
    s = sayilar(ogrenci_id)
    istasyonlar = [
        {
            **{k: v for k, v in i.items() if k != "alan"},
            "durum": "denendi" if s[i["alan"]] else "denenmedi",
        }
        for i in ISTASYONLAR
    ]
    siradaki = next((i for i in istasyonlar if i["durum"] == "denenmedi"), None)
    return {
        "ogrenci": ogrenci_id,
        "ad": state.SINIF[ogrenci_id]["ad"],
        "prova_aciklamasi": PROVA_ACIKLAMASI,
        "istasyonlar": istasyonlar,
        "siradaki": siradaki,
        "oneriliyor": oneriliyor(ogrenci_id),
    }
