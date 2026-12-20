"""Birlikte Oyna akışı: bir öğrenci beş adımın hangisinde?

Arayüzdeki adım şeridi (1 Tercihler ... 5 Sınıf köprüsü) bu hesaptan gelir.
Her adım için durum: "tamam", "aktif", "sirada" ya da "atlandi".
Kademeli programda olmayan öğrenci ısınma ve öğretmen kararı adımlarını atlar.
"""

import state

from . import ogretmen_karari, sinif_koprusu
from .oturum import ogrencinin_son_oturumu

ADIMLAR = [
    ("tercihler", "Tercihler"),
    ("isinma", "Isınma oyunu"),
    ("ogretmen_karari", "Öğretmen kararı"),
    ("uzman_istasyonu", "Uzman istasyonu"),
    ("sinif_koprusu", "Sınıf köprüsü"),
]


def _oturumlar(ogrenci_id, tip):
    return [
        o for o in state.OTURUMLAR.values() if ogrenci_id in o["ogrenciler"] and o["tip"] == tip
    ]


def akis(ogrenci_id):
    o = state.SINIF[ogrenci_id]
    kademeli = bool(o["kademeli_program"].get("aktif"))
    son = ogrencinin_son_oturumu(ogrenci_id)
    isinmalar = _oturumlar(ogrenci_id, "isinma")
    uzmanlar = _oturumlar(ogrenci_id, "uzman_istasyonu")
    karar = ogretmen_karari.ozet(ogrenci_id)
    kopru = sinif_koprusu.durum()

    # Bugünlük bitirilen (ayrılınan) oturum tamamlanmış sayılmaz.
    isinmalar = [x for x in isinmalar if not x.get("ayrilan")]
    uzmanlar = [x for x in uzmanlar if not x.get("ayrilan")]
    isinma_suruyor = any(not x["bitti"] for x in isinmalar)
    uzman_suruyor = any(not x["bitti"] for x in uzmanlar)
    uzman_bitti = any(x["bitti"] for x in uzmanlar)

    # 1. Tercihler: ilk oturum açılana kadar aktif.
    tercihler = "tamam" if son else "aktif"

    # 2. Isınma: yalnızca kademeli programdaki (ya da ısınma oynamış) öğrenci için.
    if not kademeli and not isinmalar:
        isinma = "atlandi"
    elif isinma_suruyor:
        isinma = "aktif"
    elif isinmalar or uzmanlar:
        isinma = "tamam"
    else:
        isinma = "sirada"

    # 3. Öğretmen kararı: ısınmadan sonra, uzman istasyonundan önce.
    if isinma == "atlandi":
        ogretmen = "atlandi"
    elif uzmanlar or karar["durum"] == "onaylandi":
        ogretmen = "tamam"
    elif isinma == "tamam":
        ogretmen = "aktif"
    else:
        ogretmen = "sirada"

    # 4. Uzman istasyonu ve 5. Sınıf köprüsü.
    uzman = "aktif" if uzman_suruyor else "tamam" if uzman_bitti else "sirada"
    kopru_durumu = "tamam" if uzman_bitti else "sirada"

    durum = {
        "tercihler": tercihler,
        "isinma": isinma,
        "ogretmen_karari": ogretmen,
        "uzman_istasyonu": uzman,
        "sinif_koprusu": kopru_durumu,
    }
    aciklama = {
        "tercihler": "Ekranını, konuşma biçimini ve dünyanı seç; sonra bugünün planına bak.",
        "isinma": "Yarım harita: ipuçlarınızı paylaşıp doğru yeri birlikte bulun.",
        "ogretmen_karari": karar["mesaj"],
        "uzman_istasyonu": "Biriniz anlatır, diğeriniz öğrenir; birlikte bir görev çözersiniz.",
        "sinif_koprusu": kopru["mesaj"],
    }

    adimlar = [{"id": i, "ad": ad, "durum": durum[i], "aciklama": aciklama[i]} for i, ad in ADIMLAR]
    aktif = next((a for a in adimlar if a["durum"] == "aktif"), None) or next(
        (a for a in adimlar if a["durum"] == "sirada"), adimlar[-1]
    )
    return {
        "ogrenci": ogrenci_id,
        "aktif": aktif["id"],
        "adimlar": adimlar,
        "son_oturum": son["id"] if son else None,
    }
