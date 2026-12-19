"""Ortak oturum: açma, görünüm ve hamle yönlendirme.

Oturumun türüne göre işi ilgili adımın modülüne verir:
- "isinma"          -> isinma.py
- "uzman_istasyonu" -> uzman_istasyonu.py

Mola ve devam her iki türde de aynıdır ve sıradan bağımsızdır: bir öğrenci
istediği an mola verebilir, açıklama yapması gerekmez.
Durum bellekte tutulur; arayüz saniyede bir yoklar.
"""

import copy

import engine
import state

from . import eslesme, isinma, sinif_koprusu, tesekkur, uzman_istasyonu
from .ortak import HamleHatasi

# Sıra kuralı dışında kalan hamleler: cevaplar ikisinden biri tarafından verilebilir.
SIRADAN_BAGIMSIZ = ("anlama_kontrolu", "ortak_gorev")

MODULLER = {"isinma": isinma, "uzman_istasyonu": uzman_istasyonu}

ES_MOLA_KARTI = "Arkadaşın kısa bir mola verdi. Hazır olunca devam edeceksiniz."
ES_AYRILMA_KARTI = "Arkadaşın bugünlük oturumu bitirdi. Birlikte çalıştığın için teşekkürler."
DURAKLATILDI = "Arkadaşın şu an bağlı değil. Bekleyebilir ya da sonra devam edebilirsiniz."
# Duraklatılmış oturumda yalnızca bunlar yapılabilir: mola, devam, bugünlük bitirmek.
DURAKLATMADA_SERBEST = ("mola", "devam", "ayril")


def olustur(a_id, b_id, tip=None):
    """İkili için oturum açar. Tip boşsa aşamaya göre seçilir (aşama 1: ısınma)."""
    A, B = state.SINIF[a_id], state.SINIF[b_id]
    if not engine.izinli(A, B):
        raise HamleHatasi("Kademeli programdaki öğrenci yalnızca tanıdık akranıyla eşleşebilir")
    odak = eslesme.odak(a_id, b_id)
    tip = tip or engine._oturum_tipi(A, B)

    # Kademeli öğrenci varsa ilk sıra ve tema onundur: öngörülebilirlik.
    ilk = next((o["id"] for o in (A, B) if engine.kademeli(o)), a_id)
    tema = state.SINIF[ilk]["tercih_profili"]["ilgi_alani"]

    oid = f"o{len(state.OTURUMLAR) + 1}"
    o = {
        "id": oid,
        "tip": tip,
        "ogrenciler": [a_id, b_id],
        "odak": odak,
        "tema": tema,
        "sira": ilk,
        "adim_no": 1,
        "paylasilan": [],
        "aciklama": None,
        "anlama_kontrolu": None,
        "ortak_gorev": None,
        "ipucu_acildi": False,
        "mola": None,
        "molalar": [],
        "bitti": False,
        "kopru_tasi": False,
        "yeni_istasyon": False,
        "kart_kaynagi": None,
        "baslangic": state.simdi(),
        "bitis": None,
        "ayrilan": None,
        "tesekkurler": [],
        # Canlı (iki ayrı cihaz) oturum: bağlantı koparsa "duraklatildi" olur; ceza değildir,
        # mola ya da ayrılma sayılmaz (canli/durum.py).
        "canli": False,
        "durum": "devam",
        "duraklatmalar": 0,
    }
    if tip == "isinma":
        isinma.kur(o, tema)
    else:
        uzman_istasyonu.kur(o, odak, tema)
    state.OTURUMLAR[oid] = o
    return o


def gorunum(o):
    """Oturumun arayüze gidecek hali: doğru cevaplar gizli, köprü durumu ekli."""
    g = copy.deepcopy(o)
    isinma.gizle(g)
    uzman_istasyonu.gizle(g, o["ipucu_acildi"])
    g["sinif_koprusu"] = sinif_koprusu.kisa()
    if o["tip"] == "uzman_istasyonu":
        g["tesekkur_secenekleri"] = tesekkur.SECENEKLER
    return g


def ogrenci_gorunumu(o, ogrenci=None):
    """Bir öğrencinin ekranı için görünüm: yalnızca kendi ipuçlarını görür."""
    g = gorunum(o)
    if "ipuclari" in g:
        g["benim_ipuclarim"] = g["ipuclari"].get(ogrenci, []) if ogrenci else []
        del g["ipuclari"]
    return g


def _gecmise_yaz(o, basarili):
    """Biten oturumu geçmişe ekler: öğrenci kartı, dönüşüm ve öneri kuralları bunu okur."""
    state.GECMIS.append(
        {
            "id": o["id"],
            "ogrenciler": list(o["ogrenciler"]),
            "tip": o["tip"],
            "adim": o["odak"]["adim"] if o.get("odak") and o["tip"] == "uzman_istasyonu" else None,
            "anlatan": o["odak"]["anlatan"]
            if o.get("odak") and o["tip"] == "uzman_istasyonu"
            else None,
            "basarili": basarili,
            "molalar": {
                i: sum(1 for m in o["molalar"] if m["ogrenci"] == i)
                for i in o["ogrenciler"]
                if any(m["ogrenci"] == i for m in o["molalar"])
            },
            "ayrilan": o["ayrilan"],
            "tarih": o["bitis"],
            "not": o["oyun"]["ad"] if o.get("oyun") else None,
        }
    )


def _mesajlari_sil(o):
    """Oturum içi yazışma oturum bitince bellekten silinir (canli/mesajlar.py)."""
    from canli import mesajlar

    mesajlar.sil(o["id"])


def _bitir(o):
    if o.get("durum") == "duraklatildi":
        return  # duraklatılmış oturum bitmez; katılımcı dönünce sürer
    _mesajlari_sil(o)
    o["bitti"] = True
    o["bitis"] = state.simdi()
    for i in o["ogrenciler"]:
        state.SINIF[i]["katilim"]["tamamlanan_oturum"] += 1
    MODULLER[o["tip"]].bitir(o)
    _gecmise_yaz(o, basarili=True)
    state.DINLEMEK_ISTEYEN.difference_update(o["ogrenciler"])  # rol tercihi yalnızca o tur içindi


def _ayril(o, ogrenci):
    """Öngörülebilir çıkış: öğrenci açıklama yapmadan oturumu bugünlük bitirir. Ceza yoktur."""
    o["bitti"] = True
    o["bitis"] = state.simdi()
    o["mola"] = None
    o["ayrilan"] = ogrenci
    _mesajlari_sil(o)
    state.SINIF[ogrenci]["katilim"]["erken_ayrilma"] += 1
    _gecmise_yaz(o, basarili=False)
    state.DINLEMEK_ISTEYEN.difference_update(o["ogrenciler"])


def hamle(o, ogrenci, tur, deger=None):
    """Hamleyi denetler ve ilgili modüle iletir. Ek bilgi (ör. eşe gösterilecek kart) döner."""
    if ogrenci not in o["ogrenciler"]:
        raise HamleHatasi("Bu öğrenci oturumda değil")

    if tur == "mola":
        o["mola"] = ogrenci
        o["molalar"].append({"ogrenci": ogrenci, "zaman": state.simdi()})
        state.SINIF[ogrenci]["katilim"]["mola"] += 1
        return {"es_karti": ES_MOLA_KARTI}
    if tur == "devam":
        o["mola"] = None
        return {}
    if tur == "ayril":
        if o["bitti"]:
            raise HamleHatasi("Oturum zaten bitti")
        _ayril(o, ogrenci)
        return {"es_karti": ES_AYRILMA_KARTI}

    if o["bitti"]:
        raise HamleHatasi("Oturum bitti")
    if o.get("durum") == "duraklatildi" and tur not in DURAKLATMADA_SERBEST:
        raise HamleHatasi(DURAKLATILDI)
    if o["mola"]:
        raise HamleHatasi("Mola sürüyor")
    if tur not in SIRADAN_BAGIMSIZ and o["sira"] != ogrenci:
        raise HamleHatasi("Sıra arkadaşında")

    if MODULLER[o["tip"]].hamle(o, ogrenci, tur, deger):
        _bitir(o)
    return {}


def ogrencinin_son_oturumu(ogrenci_id):
    """Öğrencinin en son açılan oturumu (yoksa None)."""
    oturumlar = reversed(state.OTURUMLAR.values())
    return next((o for o in oturumlar if ogrenci_id in o["ogrenciler"]), None)
