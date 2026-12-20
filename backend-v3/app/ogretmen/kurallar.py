"""Öğretmen paneli.

Öneriler LLM'den değil açık kurallardan gelir; her biri dayandığı veriyi söyler.
"""

from app.cekirdek import durum
from app.eslestirme import motor


def _asama_gecisi(o):
    kp, k = o["kademeli_program"], o["katilim"]
    if (
        kp.get("aktif")
        and kp["asama"] < 3
        and k["tamamlanan_oturum"] >= 3
        and k["mola"] <= 1
        and k["hazirim"]
    ):
        return {
            "id": f"asama-{o['id']}",
            "ogrenci": o["id"],
            "tur": "asama_gecisi",
            "metin": f"{o['ad']} Aşama {kp['asama'] + 1}'ye geçmeye hazır olabilir.",
            "dayanak": (
                f"{k['tamamlanan_oturum']} oturuma dayanıyor; "
                f'{k["mola"]} mola; öğrenci "hazırım" dedi'
            ),
        }


def _anlatici_adaylari(ogrenciler):
    sonuc = []
    for o in ogrenciler:
        adim, skor = max(o["skorlar"].items(), key=lambda x: x[1])
        ihtiyac = [x["ad"] for x in ogrenciler if x is not o and x["skorlar"][adim] < motor.GAP]
        if skor >= 0.9 and ihtiyac:
            sonuc.append(
                (
                    motor.kademeli(o),
                    skor,
                    {
                        "id": f"anlatici-{o['id']}-{adim}",
                        "ogrenci": o["id"],
                        "tur": "anlatici_adayi",
                        "metin": (
                            f"{o['ad']} {durum.ADIM_ADLARI[adim]} adımında güçlü; "
                            "bu hafta anlatıcı olarak denenebilir."
                        ),
                        "dayanak": (
                            f"{adim} skoru {skor}; bu adımda açığı olan: {', '.join(ihtiyac)}"
                        ),
                    },
                )
            )
    sonuc.sort(key=lambda t: (t[0], t[1]), reverse=True)
    return [s[2] for s in sonuc[:2]]


def _sinif_geneli(ogrenciler):
    sonuc = []
    for a in durum.KONU["adimlar"]:
        n = sum(1 for o in ogrenciler if o["skorlar"][a["id"]] < motor.GAP)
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
    ogr = list(durum.SINIF.values())
    hepsi = [x for x in map(_asama_gecisi, ogr) if x] + _anlatici_adaylari(ogr) + _sinif_geneli(ogr)
    return [x for x in hepsi if x["id"] not in durum.KARARLAR]


def ozet():
    ogr = list(durum.SINIF.values())
    return {
        "isi_haritasi": {
            a["id"]: sum(1 for o in ogr if o["skorlar"][a["id"]] < motor.GAP)
            for a in durum.KONU["adimlar"]
        },
        "sinif_koprusu": {**durum.KOPRU, "tamamlandi": durum.KOPRU["tas"] >= durum.KOPRU["hedef"]},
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
            }
            for o in ogr
        ],
    }


def karar_ver(oneri_id, karar):
    oneri = next((x for x in oneriler() if x["id"] == oneri_id), None)
    if not oneri:
        return None
    if karar == "uygula" and oneri["tur"] == "asama_gecisi":
        o = durum.SINIF[oneri["ogrenci"]]
        o["kademeli_program"]["asama"] += 1
        o["katilim"]["hazirim"] = False
    durum.KARARLAR[oneri_id] = karar
    return {"oneri": oneri, "karar": karar}
