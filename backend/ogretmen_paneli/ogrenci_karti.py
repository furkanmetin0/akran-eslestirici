"""Öğrenci kartı: öğretmen panelinde öğrencinin adına tıklayınca açılır.

Yalnızca gözlemlenebilir eğitim verisi gösterilir: skorlar, katılım, aşama, ikili geçmişi.
Duygu, tanı tahmini ya da kişilik etiketi yoktur.
"""

import engine
import ogretmen
import state
from hazirlik import ilerleme as hazirlik_ilerleme

from . import gecis
from .kademeli import ASAMA_ADLARI, gecmis

ILETISIM = {
    "yazili": "Yazarak",
    "hazir_cumle": "Hazır cümlelerle",
    "emoji": "Emojiyle",
    "sozlu": "Konuşarak",
}
TEMA = {
    "trenler": "Trenler",
    "uzay": "Uzay",
    "hayvanlar": "Hayvanlar",
    "blok_dunyasi": "Blok dünyası",
}


def _skor_durumu(skor):
    if skor < engine.GAP:
        return "acik"
    return "guclu" if skor >= engine.STRENGTH else "orta"


def _skor_degisimleri(ogrenci_id):
    """Bu çalıştırmadaki uzman istasyonlarından gelen skor değişimleri, adıma göre."""
    sonuc = {}
    for o in state.OTURUMLAR.values():
        d = o.get("skor_degisimi")
        if d and d["ogrenci"] == ogrenci_id:
            ilk = sonuc.get(d["adim"], {}).get("eski", d["eski"])
            sonuc[d["adim"]] = {"eski": ilk, "yeni": d["yeni"]}
    return sonuc


def _rol(kayit, ogrenci_id):
    if kayit["tip"] == "isinma":
        return "Birlikte oynadılar"
    return "Anlattı" if kayit.get("anlatan") == ogrenci_id else "Öğrendi"


def ikili_gecmisi(ogrenci_id):
    ad = {i: o["ad"] for i, o in state.SINIF.items()}
    kayitlar = []
    for k in reversed(state.GECMIS):
        if ogrenci_id not in k["ogrenciler"]:
            continue
        es = next(x for x in k["ogrenciler"] if x != ogrenci_id)
        kayitlar.append(
            {
                "id": k["id"],
                "tarih": k["tarih"],
                "es": es,
                "es_ad": ad.get(es, es),
                "tip": k["tip"],
                "tip_adi": "Isınma oyunu" if k["tip"] == "isinma" else "Uzman istasyonu",
                "adim": k["adim"],
                "adim_adi": state.ADIM_ADLARI.get(k["adim"]) if k["adim"] else None,
                "rol": _rol(k, ogrenci_id),
                "basarili": k["basarili"],
                "mola": k["molalar"].get(ogrenci_id, 0),
                "erken_ayrilma": k["ayrilan"] == ogrenci_id,
                "es_ayrildi": bool(k["ayrilan"]) and k["ayrilan"] != ogrenci_id,
                "not": k.get("not"),
            }
        )
    return kayitlar


def _es_ozeti(gecmis_kayitlari):
    """Hangi arkadaşla kaç oturum, kaçı başarılı: dönüşümün işleyip işlemediği buradan görünür."""
    ozet = {}
    for k in gecmis_kayitlari:
        e = ozet.setdefault(
            k["es"], {"es": k["es"], "es_ad": k["es_ad"], "oturum": 0, "basarili": 0}
        )
        e["oturum"] += 1
        e["basarili"] += int(k["basarili"])
    return sorted(ozet.values(), key=lambda e: -e["oturum"])


def kart(ogrenci_id):
    o = state.SINIF[ogrenci_id]
    kp = o["kademeli_program"]
    k = o["katilim"]
    degisim = _skor_degisimleri(ogrenci_id)
    ikili = ikili_gecmisi(ogrenci_id)
    son3 = ikili[:3]
    tp = o["tercih_profili"]

    asama = kp["asama"] if kp.get("aktif") else None
    asamalar = [
        {
            "no": n,
            "ad": a,
            "durum": "gecildi"
            if asama is not None and n < asama
            else "burada"
            if n == asama
            else "sirada",
        }
        for n, a in ASAMA_ADLARI.items()
    ]

    return {
        "id": ogrenci_id,
        "ad": o["ad"],
        "skorlar": [
            {
                "adim": a["id"],
                "ad": a["ad"],
                "skor": o["skorlar"].get(a["id"], 0),
                "durum": _skor_durumu(o["skorlar"].get(a["id"], 0)),
                "degisim": degisim.get(a["id"]),
            }
            for a in state.KONU["adimlar"]
        ],
        "gucluler": [state.ADIM_ADLARI[x] for x in sorted(engine.strengths(o["skorlar"]))],
        "aciklar": [state.ADIM_ADLARI[x] for x in sorted(engine.gaps(o["skorlar"]))],
        "tercih": {
            "sade_mod": tp["sade_mod"],
            "iletisim": ILETISIM[tp["iletisim"]],
            "ilgi_alani": TEMA[tp["ilgi_alani"]],
        },
        "katilim": {
            "tamamlanan_oturum": k["tamamlanan_oturum"],
            "mola": k["mola"],
            "erken_ayrilma": k["erken_ayrilma"],
            "hazirim": bool(k.get("hazirim")),
            "kesif_tamam": bool(k.get("kesif_tamam")),
            "son_oturumlarda_mola": sum(x["mola"] for x in son3),
            "son_oturumlarda_erken_ayrilma": sum(1 for x in son3 if x["erken_ayrilma"]),
            "anlatici_oldugu": sum(1 for x in ikili if x["rol"] == "Anlattı" and x["basarili"]),
            "bu_asamada": gecis.sayilar(ogrenci_id) if kp.get("aktif") else None,
        },
        "kademeli": {
            "aktif": bool(kp.get("aktif")),
            "asama": asama,
            "asama_adi": ASAMA_ADLARI.get(asama) if asama is not None else None,
            "asamalar": asamalar,
            "tanidik": [
                {"id": t, "ad": state.SINIF[t]["ad"]} for t in kp.get("tanidik_akranlar", [])
            ],
            "gecmis": list(reversed(gecmis(ogrenci_id))),
            "gecis_kosullari": gecis.kosullar(ogrenci_id) if kp.get("aktif") else [],
            "onay": kp.get("onay"),
            "akran_onayi": kp.get("akran_onayi"),
        },
        # Hazırlık köşesi: yalnızca sayılar ve tarih; öğrencinin yazdığı metin yok.
        "hazirlik": hazirlik_ilerleme.sayilar(ogrenci_id),
        "ikili_gecmisi": ikili,
        "es_ozeti": _es_ozeti(ikili),
        "oneriler": [x for x in ogretmen.oneriler() if x["ogrenci"] == ogrenci_id],
        "sinif_arkadaslari": [
            {"id": i, "ad": x["ad"]} for i, x in state.SINIF.items() if i != ogrenci_id
        ],
    }
