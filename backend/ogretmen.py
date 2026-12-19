"""Öğretmen paneli.

Öneriler LLM'den değil açık kurallardan gelir; her biri dayandığı veriyi söyler.
"""

import engine
import state
from ogretmen_paneli import gecis

SIK_MOLA_ESIGI = 2  # son 3 oturumda mola + erken ayrılma bundan fazlaysa


ASAMA_METNI = {
    0: "Aşama 1'e (ısınma oyunları) geçmeye hazır olabilir.",
    1: "Aşama 2'ye (ders köprüsü) geçmeye hazır olabilir.",
    2: "Aşama 3'e (sınıfa katılım) geçmeye hazır olabilir.",
}


def _asama_gecisi(o):
    """Koşullar ogretmen_paneli/gecis.py'de; burada yalnızca öneri kartına dönüşür."""
    kp = o["kademeli_program"]
    if not kp.get("aktif") or kp["asama"] >= 3 or not gecis.hazir_mi(o["id"]):
        return None
    oneri = {
        "id": f"asama-{o['id']}-{kp['asama']}",
        "ogrenci": o["id"],
        "tur": "asama_gecisi",
        "metin": f"{o['ad']} {ASAMA_METNI[kp['asama']]}",
        "dayanak": gecis.dayanak(o["id"]),
    }
    if kp["asama"] == 2:
        # Sınıfa açılma: öğretmen isterse ilk yeni arkadaşı da seçer.
        from ogretmen_paneli import sinifa_acilma

        oneri["yeni_arkadas_adaylari"] = sinifa_acilma.yeni_arkadas_adaylari(o["id"])
    return oneri


def _sik_mola(o):
    """Son 3 oturumda sık mola ya da erken ayrılma: eşi değiştirmek ya da önceki aşamaya dönmek."""
    son = [k for k in state.GECMIS if o["id"] in k["ogrenciler"]][-3:]
    mola = sum(k["molalar"].get(o["id"], 0) for k in son)
    ayrilma = sum(1 for k in son if k["ayrilan"] == o["id"])
    if len(son) < 2 or mola + ayrilma <= SIK_MOLA_ESIGI:
        return None
    kp = o["kademeli_program"]
    geri = kp.get("aktif") and kp["asama"] > 0
    return {
        "id": f"mola-{o['id']}-{len(state.GECMIS)}",
        "ogrenci": o["id"],
        "tur": "sik_mola",
        "metin": (
            f"{o['ad']} son oturumlarda sık mola verdi; "
            + (
                "eşini değiştirmeyi ya da bir önceki aşamaya dönmeyi düşünebilirsiniz."
                if geri
                else "eşini değiştirmeyi ya da oturumları kısaltmayı düşünebilirsiniz."
            )
        ),
        "dayanak": f"Son {len(son)} oturumda {mola} mola, {ayrilma} erken ayrılma",
        "uygula_etkisi": "Önceki aşamaya döner" if geri else None,
    }


def _anlatici_adaylari(ogrenciler):
    sonuc = []
    for o in ogrenciler:
        adim, skor = max(o["skorlar"].items(), key=lambda x: x[1])
        ihtiyac = [x["ad"] for x in ogrenciler if x is not o and x["skorlar"][adim] < engine.GAP]
        if skor >= 0.9 and ihtiyac:
            sonuc.append(
                (
                    engine.kademeli(o),
                    skor,
                    {
                        "id": f"anlatici-{o['id']}-{adim}",
                        "ogrenci": o["id"],
                        "tur": "anlatici_adayi",
                        "metin": (
                            f"{o['ad']} {state.ADIM_ADLARI[adim]} adımında güçlü; "
                            "bu hafta anlatıcı olarak denenebilir."
                        ),
                        "dayanak": (
                            f"{adim} skoru {skor:.2f}".replace(".", ",")
                            + f"; bu adımda açığı olan: {', '.join(ihtiyac)}"
                        ),
                    },
                )
            )
    sonuc.sort(key=lambda t: (t[0], t[1]), reverse=True)
    return [s[2] for s in sonuc[:2]]


def _sinif_geneli(ogrenciler):
    sonuc = []
    for a in state.KONU["adimlar"]:
        n = sum(1 for o in ogrenciler if o["skorlar"][a["id"]] < engine.GAP)
        if n > len(ogrenciler) / 2:
            sonuc.append(
                {
                    "id": f"sinif-{a['id']}",
                    "ogrenci": None,
                    "tur": "sinif_geneli",
                    "metin": (
                        f"{a['ad']} adımında sınıfın çoğunda açık var; "
                        "bu adımı sınıfa yeniden anlatmak daha verimli olabilir."
                    ),
                    "dayanak": f"{n}/{len(ogrenciler)} öğrencide açık",
                }
            )
    return sonuc


def oneriler():
    ogr = list(state.SINIF.values())
    hepsi = (
        [x for x in map(_asama_gecisi, ogr) if x]
        + [x for x in map(_sik_mola, ogr) if x]
        + _anlatici_adaylari(ogr)
        + _sinif_geneli(ogr)
    )
    return [x for x in hepsi if x["id"] not in state.KARARLAR]


def ozet():
    from canli.durum import ogretmen_durumu  # döngüsel içe aktarmayı önlemek için burada

    ogr = list(state.SINIF.values())
    return {
        "isi_haritasi": {
            a["id"]: sum(1 for o in ogr if o["skorlar"][a["id"]] < engine.GAP)
            for a in state.KONU["adimlar"]
        },
        "sinif_koprusu": {
            "tas": state.KOPRU["tas"],
            "hedef": state.KOPRU["hedef"],
            "tamamlandi": state.KOPRU["tas"] >= state.KOPRU["hedef"],
        },
        "oneriler": oneriler(),
        "ogrenciler": [
            {
                "id": o["id"],
                "ad": o["ad"],
                "skorlar": o["skorlar"],
                "asama": o["kademeli_program"]["asama"]
                if o["kademeli_program"].get("aktif")
                else None,
                "katilim": o["katilim"],
                # Yalnızca bağlantı durumu: bağlı, bekliyor, oturumda, duraklatıldı, bağlı değil.
                "baglanti": ogretmen_durumu(o["id"]),
            }
            for o in ogr
        ],
    }


def karar_ver(oneri_id, karar, gerekce=None, yeni_arkadas=None):
    """Geriye uyum: karar mantığı birlikte_oyna/ogretmen_karari.py dosyasında."""
    from birlikte_oyna import ogretmen_karari

    return ogretmen_karari.karar_ver(oneri_id, karar, gerekce, yeni_arkadas)
