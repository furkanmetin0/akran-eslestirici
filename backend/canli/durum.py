"""Bir öğrencinin canlı durumu (WebSocket ve yoklama yedeği aynı özeti kullanır) ve duraklatma.

Bağlantı kopması ceza değildir: oturum bitmez, duraklatılır. Duraklatma mola ya da ayrılma
sayılmaz; GECMIS'e yazılmaz ve öğretmen kurallarını tetiklemez (ayrı "duraklatmalar" sayısı).
"""

import state
from birlikte_oyna.oturum import ogrenci_gorunumu

from . import lobi, mesajlar, varlik

ARKADAS_BAGLI_DEGIL = "Arkadaşın şu an bağlı değil. Bekleyebilir ya da sonra devam edebilirsiniz."


def duraklatma_guncelle():
    """Canlı ve süren oturumlarda katılımcılardan biri bağlı değilse oturumu duraklatır."""
    for o in list(state.OTURUMLAR.values()):
        if not o.get("canli") or o["bitti"]:
            continue
        hepsi_bagli = all(varlik.bagli(i) for i in o["ogrenciler"])
        if not hepsi_bagli and o.get("durum") != "duraklatildi":
            o["durum"] = "duraklatildi"
            o["duraklatmalar"] = o.get("duraklatmalar", 0) + 1
        elif hepsi_bagli and o.get("durum") == "duraklatildi":
            o["durum"] = "devam"


def ogrenci_ozeti(ogrenci, kapanis_al=False):
    d = lobi.davet_bul(ogrenci)
    o = lobi.canli_oturumu(ogrenci)
    es = None
    if d:
        es = d["b"] if ogrenci == d["a"] else d["a"]
    elif o and not o["bitti"]:
        es = next(i for i in o["ogrenciler"] if i != ogrenci)
    return {
        "varlik": lobi.varlik_durumu(ogrenci),
        "metin": lobi.bekleme_metni(ogrenci),
        "davet": lobi.davet_gorunumu(d, ogrenci) if d else None,
        "kapanis": lobi.KAPANIS.pop(ogrenci, None) if kapanis_al else lobi.KAPANIS.get(ogrenci),
        # Tek kaynak: öğrenci yalnızca kendi ipuçlarını görür; doğru cevap gizlidir.
        "oturum": ogrenci_gorunumu(o, ogrenci) if o else None,
        "arkadas": {
            "id": es,
            "ad": state.SINIF[es]["ad"],
            "bagli": varlik.bagli(es),
        }
        if es
        else None,
        "mesajlar": mesajlar.liste(o["id"]) if o else [],
        "kaliplar": mesajlar.kaliplar(o) if o else list(mesajlar.GENEL_KALIPLAR),
        "yazi_izni": mesajlar.yazi_izni(*o["ogrenciler"]) if o else False,
    }


def ogretmen_durumu(ogrenci):
    """Öğretmen yalnızca bağlantı durumunu görür.

    bagli, bekliyor, oturumda, duraklatildi, bagli_degil. Duygu, tahmin ya da etiket yok.
    """
    v = lobi.varlik_durumu(ogrenci)
    if v == "oturumda":
        o = lobi.canli_oturumu(ogrenci, yalniz_suren=True)
        return "duraklatildi" if o and o.get("durum") == "duraklatildi" else "oturumda"
    o = lobi.canli_oturumu(ogrenci, yalniz_suren=True)
    if o and o.get("durum") == "duraklatildi":
        return "duraklatildi"
    return {"cevrimici": "bagli", "hazir_bekliyor": "bekliyor"}.get(v, "bagli_degil")


def sinif_durumu():
    return [
        {"id": i, "ad": o["ad"], "baglanti": ogretmen_durumu(i)} for i, o in state.SINIF.items()
    ]


def temizle():
    lobi.temizle()
    mesajlar.temizle()
    varlik.temizle()
