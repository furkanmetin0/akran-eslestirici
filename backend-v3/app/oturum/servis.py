"""Ortak oturumlar: ısınma (Yarım harita) ve uzman istasyonu.

Durum bellekte; arayüz saniyede bir GET ile yoklar.
"""

import copy

from app.cekirdek import durum
from app.eslestirme import motor
from app.yapay_zeka import ipucu as yz_ipucu
from app.yapay_zeka import kart as yz

PUAN_ARTISI = 0.25
EN_COK_IPUCU = 4  # bir soruda verilecek en fazla adım adım ipucu


class HamleHatasi(Exception):
    pass


def _diger(o, ogrenci):
    a, b = o["ogrenciler"]
    return b if ogrenci == a else a


def _katilim_artir(o):
    for i in o["ogrenciler"]:
        durum.SINIF[i]["katilim"]["tamamlanan_oturum"] += 1


def _oyun_sec(tema, a_id, b_id):
    """Temadaki oyunları sırayla verir: aynı ikili her ısınmada yeni bir bulmaca görür."""
    oyunlar = [g for g in durum.ISINMA_OYUNLARI if g["tema"] == tema] or durum.ISINMA_OYUNLARI[:1]
    onceki = sum(
        1
        for o in durum.OTURUMLAR.values()
        if o["tip"] == "isinma" and set(o["ogrenciler"]) == {a_id, b_id}
    )
    return oyunlar[onceki % len(oyunlar)]


def olustur(a_id, b_id, tip=None):
    A, B = durum.SINIF[a_id], durum.SINIF[b_id]
    if not motor.izinli(A, B):
        raise HamleHatasi("Kademeli programdaki öğrenci yalnızca tanıdık akranıyla eşleşebilir")
    _, a_og, b_og = motor.cift_skoru(A, B)
    odak = motor.odak_sec(A, B, a_og, b_og)
    tip = tip or motor.oturum_tipi(A, B)
    oid = f"o{len(durum.OTURUMLAR) + 1}"
    # Kademeli öğrenci varsa ilk sıra ve tema onun: öngörülebilirlik
    ilk = next((o["id"] for o in (A, B) if motor.kademeli(o)), a_id)
    tema = durum.SINIF[ilk]["tercih_profili"]["ilgi_alani"]
    o = {
        "id": oid,
        "tip": tip,
        "ogrenciler": [a_id, b_id],
        "odak": odak,
        "sira": ilk,
        "adim_no": 1,
        "paylasilan": [],
        "aciklama": None,
        "anlama_kontrolu": None,
        "ipucu_acildi": False,
        "mola": None,
        "bitti": False,
        "kopru_tasi": False,
        "yeni_istasyon": False,
        "kart_kaynagi": None,
        "adim_ipuclari": [],  # uzman istasyonunda takılınca açılan ipuçları: {metin, kaynak}
    }
    if tip == "isinma":
        oyun = copy.deepcopy(_oyun_sec(tema, a_id, b_id))
        o["oyun"] = oyun
        o["ipuclari"] = {a_id: oyun["ipuclari_a"], b_id: oyun["ipuclari_b"]}
    else:
        if not odak:
            raise HamleHatasi("Bu ikili için uzman istasyonu adımı yok")
        anl, ogr = durum.SINIF[odak["anlatan"]], durum.SINIF[odak["ogrenen"]]
        kart, kaynak = yz.kopru_karti(
            {
                "anlatan": anl["id"],
                "ogrenen": ogr["id"],
                "adim": odak["adim"],
                "adim_adi": durum.ADIM_ADLARI[odak["adim"]],
                "ilgi_alani": tema,
                "iletisim": anl["tercih_profili"]["iletisim"],
                "sade_mod": anl["tercih_profili"]["sade_mod"],
            }
        )
        o["kart"], o["kart_kaynagi"] = kart, kaynak
        o["sira"] = odak["anlatan"]
    durum.OTURUMLAR[oid] = o
    return o


def gorunum(o):
    """Doğru cevapları gizleyerek döner."""
    g = copy.deepcopy(o)
    if "oyun" in g:
        g["oyun"].pop("dogru", None)
        g["oyun"].pop("ipuclari_a", None)
        g["oyun"].pop("ipuclari_b", None)
        if not o["ipucu_acildi"]:
            g["oyun"].pop("ek_ipucu", None)  # yanlış seçimden sonra açılır
    if "kart" in g:
        g["kart"]["ortak_gorev"].pop("dogru", None)
        g["kart"]["anlama_kontrolu"].pop("dogru", None)
        if not o["ipucu_acildi"]:
            g["kart"]["anlama_kontrolu"].pop("ipucu", None)
    g["sinif_koprusu"] = dict(durum.KOPRU)
    return g


def _bitir(o):
    o["bitti"] = True
    _katilim_artir(o)
    if o["tip"] == "isinma":
        o["yeni_istasyon"] = True
    else:
        o["kopru_tasi"] = True
        durum.KOPRU["tas"] = min(durum.KOPRU["hedef"], durum.KOPRU["tas"] + 1)
        ogr, adim = durum.SINIF[o["odak"]["ogrenen"]], o["odak"]["adim"]
        eski = ogr["skorlar"][adim]
        ogr["skorlar"][adim] = round(min(1.0, eski + PUAN_ARTISI), 2)
        o["skor_degisimi"] = {
            "ogrenci": ogr["id"],
            "adim": adim,
            "eski": eski,
            "yeni": ogr["skorlar"][adim],
        }


def _ipucu_ekle(o, secilen=None):
    """Anlama kontrolü sorusu için bir sonraki adım adım ipucunu üretir (Gemini ya da kural)."""
    if len(o["adim_ipuclari"]) >= EN_COK_IPUCU:
        return
    soru = o["kart"]["anlama_kontrolu"]
    metin, kaynak = yz_ipucu.ipucu(
        {
            "adim": o["odak"]["adim"],
            "adim_adi": durum.ADIM_ADLARI[o["odak"]["adim"]],
            "soru": soru["soru"],
            "secenekler": soru["secenekler"],
            "dogru": soru["dogru"],
            "secilen": secilen,
            "onceki": [i["metin"] for i in o["adim_ipuclari"]],
            "hazir_ipucu": soru.get("ipucu", ""),
        }
    )
    o["adim_ipuclari"].append({"metin": metin, "kaynak": kaynak})
    o["ipucu_acildi"] = True


def hamle(o, ogrenci, tur, deger=None):
    if ogrenci not in o["ogrenciler"]:
        raise HamleHatasi("Bu öğrenci oturumda değil")
    if tur == "mola":
        o["mola"] = ogrenci
        durum.SINIF[ogrenci]["katilim"]["mola"] += 1
        return {"es_karti": "Arkadaşın kısa bir mola verdi. Hazır olunca devam edeceksiniz."}
    if tur == "devam":
        o["mola"] = None
        return {}
    if o["bitti"]:
        raise HamleHatasi("Oturum bitti")
    if o["mola"]:
        raise HamleHatasi("Mola sürüyor")
    if tur == "hazir_cumle" and o["sira"] != ogrenci:
        # Hazır cümle ("Tekrar anlatır mısın?") sıra beklerken de gönderilir; sırayı değiştirmez.
        o["paylasilan"].append({"ogrenci": ogrenci, "metin": str(deger)})
        return {}
    if tur == "ipucu_iste":
        # Takılan öğrenci cevap vermeden de ipucu isteyebilir; sırayı değiştirmez.
        if o["tip"] != "uzman_istasyonu" or ogrenci != o["odak"]["ogrenen"]:
            raise HamleHatasi("İpucunu soruyu cevaplayan öğrenci ister")
        _ipucu_ekle(o)
        return {}
    if tur != "anlama_kontrolu" and o["sira"] != ogrenci:
        raise HamleHatasi("Sıra arkadaşında")

    if tur == "ipucu_paylas":
        ipucu = next((i for i in o.get("ipuclari", {}).get(ogrenci, []) if i["id"] == deger), None)
        if not ipucu:
            raise HamleHatasi("Geçersiz ipucu")
        o["paylasilan"].append({"ogrenci": ogrenci, "metin": ipucu["metin"]})
    elif tur == "hazir_cumle":
        o["paylasilan"].append({"ogrenci": ogrenci, "metin": str(deger)})
    elif tur == "aciklama":
        if o["tip"] != "uzman_istasyonu" or ogrenci != o["odak"]["anlatan"]:
            raise HamleHatasi("Açıklamayı anlatan öğrenci yazar")
        o["aciklama"] = str(deger)
    elif tur == "anlama_kontrolu":
        try:
            secim = int(deger)
        except (TypeError, ValueError) as e:
            raise HamleHatasi("Cevap bir seçenek numarası olmalı") from e
        if o["tip"] == "isinma":
            dogru = secim == o["oyun"]["dogru"]
        else:
            if ogrenci != o["odak"]["ogrenen"]:
                raise HamleHatasi("Anlama kontrolünü öğrenen öğrenci yapar")
            dogru = secim == o["kart"]["anlama_kontrolu"]["dogru"]
        o["anlama_kontrolu"] = {"cevap": secim, "dogru_mu": dogru}
        if dogru:
            _bitir(o)
        elif o["tip"] == "uzman_istasyonu":
            _ipucu_ekle(o, secim)  # yanlış cevap can götürmez, bir sonraki ipucunu açar
        else:
            o["ipucu_acildi"] = True
        return {}
    elif tur != "sira_gec":
        raise HamleHatasi(f"Bilinmeyen hamle: {tur}")
    o["sira"] = _diger(o, ogrenci)
    o["adim_no"] += 1
    return {}
