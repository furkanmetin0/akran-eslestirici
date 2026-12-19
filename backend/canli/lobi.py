"""Çevrimiçi eşleşme: hazır bekleyenler, davetler, oyun kodları ve öğretmen eşleşmeleri.

- Eşleştirme mevcut kurallarla (engine.py, birlikte_oyna/eslesme.py) yalnızca çevrimiçi ve hazır
  öğrenciler arasında yapılır: tanıdık akran kuralı, dönüşüm, Aşama 0 hariç.
- Davet önce görülür (arkadaş, oyun, adım sayısı); iki taraf da onaylayınca oturum başlar.
- "Şimdi değil" cezasızdır: hiçbir sayaca yazılmaz. Öteki tarafa yalnızca nazik bir cümle gider.
"""

import random
import secrets
import time

import engine
import state
from birlikte_oyna import eslesme, isinma, oturum
from birlikte_oyna.ortak import HamleHatasi

from . import varlik

KOD_OMRU_SN = 15 * 60  # yalnızca sunucu temizliği; arayüzde sayaç yok

YENI_ARKADAS_BAKIYORUZ = "Bu sefer olmadı, yeni bir arkadaş bakıyoruz."
BEKLIYORUZ = "Sana uygun bir arkadaş bakıyoruz. İstediğin zaman çıkabilirsin."
TANIDIK_BAGLI_DEGIL = (
    "Tanıdık arkadaşların şu an bağlı değil. Bekleyebilir ya da Hazırlık köşesinde alıştırma "
    "yapabilirsin."
)
ONCE_KESIF = "Önce Keşif ve Hazırlık köşesi seni bekliyor. Hazır olunca arkadaşınla oynarsın."
ISINMA_ADIMLARI = [
    "İpuçlarınızı sırayla paylaşırsınız.",
    "Haritayı birlikte düşünürsünüz.",
    "Doğru yeri birlikte seçersiniz.",
]
UZMAN_ADIMLARI = [
    "Biriniz adımı anlatır.",
    "Ortak görevi birlikte çözersiniz.",
    "Kısa bir soruyla birbirinizi kontrol edersiniz.",
]

HAZIR: dict = {}  # ogrenci -> hazır dediği an (sıra korunur)
DAVETLER: dict = {}  # davet_id -> davet
KODLAR: dict = {}  # "4821" -> {"kod", "sahip" (öğrenci ya da None: öğretmen), "bekleyen", "zaman"}
KAPANIS: dict = {}  # ogrenci -> daveti kapanınca gösterilecek nazik cümle


def temizle():
    HAZIR.clear()
    DAVETLER.clear()
    KODLAR.clear()
    KAPANIS.clear()


# ---------- Sorgular ----------


def davet_bul(ogrenci):
    return next((d for d in DAVETLER.values() if ogrenci in (d["a"], d["b"])), None)


def canli_oturumu(ogrenci, yalniz_suren=False):
    """Öğrencinin en son canlı oturumu (biten de olabilir: özet ve teşekkür kartı için)."""
    for o in reversed(list(state.OTURUMLAR.values())):
        if o.get("canli") and ogrenci in o["ogrenciler"]:
            if yalniz_suren and o["bitti"]:
                return None
            return o
    return None


def mesgul(ogrenci):
    return davet_bul(ogrenci) is not None or canli_oturumu(ogrenci, yalniz_suren=True) is not None


def musait(ogrenci):
    return ogrenci in HAZIR and varlik.bagli(ogrenci) and not mesgul(ogrenci)


def varlik_durumu(ogrenci):
    if not varlik.bagli(ogrenci):
        return "bagli_degil"
    if canli_oturumu(ogrenci, yalniz_suren=True):
        return "oturumda"
    if ogrenci in HAZIR:
        return "hazir_bekliyor"
    return "cevrimici"


def bekleme_metni(ogrenci):
    o = state.SINIF.get(ogrenci)
    if not o:
        return None
    if engine.kesifte(o):
        return ONCE_KESIF
    if ogrenci not in HAZIR or mesgul(ogrenci):
        return None
    kp = o["kademeli_program"]
    if engine.kademeli(o) and not any(varlik.bagli(t) for t in kp.get("tanidik_akranlar", [])):
        return TANIDIK_BAGLI_DEGIL
    return BEKLIYORUZ


def davet_gorunumu(d, ogrenci):
    es = d["b"] if ogrenci == d["a"] else d["a"]
    return {
        "davet_id": d["davet_id"],
        "arkadas": {"id": es, "ad": state.SINIF[es]["ad"]},
        "tip": d["tip"],
        "oyun": d["oyun"],
        "adim_sayisi": len(d["adimlar"]),
        "adimlar": d["adimlar"],
        "kaynak": d["kaynak"],
        "ben_onayladim": bool(d["onaylar"].get(ogrenci)),
        "arkadas_onayladi": bool(d["onaylar"].get(es)),
    }


# ---------- Davetler ----------


def davet_olustur(a, b, kaynak):
    if a == b or a not in state.SINIF or b not in state.SINIF:
        raise HamleHatasi("Bu eşleşme kurulamadı.")
    A, B = state.SINIF[a], state.SINIF[b]
    if engine.kesifte(A) or engine.kesifte(B):
        raise HamleHatasi(ONCE_KESIF)
    if not engine.izinli(A, B):
        raise HamleHatasi("Bu ikili şu an birlikte oynayamaz. Öğretmenine sorabilirsin.")
    if mesgul(a) or mesgul(b):
        raise HamleHatasi("Arkadaşın şu an başka bir oyunda.")
    tip = engine._oturum_tipi(A, B)
    if tip == "isinma":
        ilk = next((x["id"] for x in (A, B) if engine.kademeli(x)), a)
        tema = state.SINIF[ilk]["tercih_profili"]["ilgi_alani"]
        oyun = f"Isınma oyunu: {isinma.oyun_onizle(tema, a, b)['ad']}"
        adimlar = ISINMA_ADIMLARI
    else:
        odak = eslesme.odak(a, b)
        if not odak:
            raise HamleHatasi("Bu ikili için bugün ortak bir adım yok.")
        oyun = f"Uzman istasyonu: {state.ADIM_ADLARI[odak['adim']]}"
        adimlar = UZMAN_ADIMLARI
    did = f"d{secrets.token_hex(3)}"
    DAVETLER[did] = {
        "davet_id": did,
        "a": a,
        "b": b,
        "tip": tip,
        "oyun": oyun,
        "adimlar": list(adimlar),
        "onaylar": {},
        "kaynak": kaynak,
        "zaman": state.simdi(),
    }
    return DAVETLER[did]


def eslestir():
    """Hazır ve bağlı öğrencilere davet gönderir.

    Sıra: önce kademeli programdaki öğrenci (yalnızca tanıdık arkadaşlarıyla eşleşebilir),
    sonra en uzun bekleyen. Her biri, eşleştirme sırasına göre en iyi müsait arkadaşını alır.
    """
    adaylar = [i for i in HAZIR if musait(i)]
    if len(adaylar) < 2:
        return []
    adaylar.sort(key=lambda i: (not engine.kademeli(state.SINIF[i]), HAZIR[i]))
    sirali = eslesme.ciftler()
    bos = set(adaylar)
    davetler = []
    for ben in adaylar:
        if ben not in bos:
            continue
        for c in sirali:
            if ben not in (c["ogrenci_a"], c["ogrenci_b"]):
                continue
            es = c["ogrenci_b"] if c["ogrenci_a"] == ben else c["ogrenci_a"]
            if es not in bos:
                continue
            try:
                davetler.append(davet_olustur(ben, es, "otomatik"))
            except HamleHatasi:
                continue
            bos -= {ben, es}
            break
    return davetler


def hazirim(ogrenci):
    if engine.kesifte(state.SINIF[ogrenci]):
        raise HamleHatasi(ONCE_KESIF)
    if mesgul(ogrenci):
        return
    HAZIR.setdefault(ogrenci, time.monotonic())
    eslestir()


def _kapat(d, kapatan):
    """Daveti sessizce kapatır; öteki tarafa nazik cümle. Hiçbir sayaca yazılmaz."""
    DAVETLER.pop(d["davet_id"], None)
    diger = d["b"] if kapatan == d["a"] else d["a"]
    KAPANIS[diger] = YENI_ARKADAS_BAKIYORUZ
    HAZIR.pop(kapatan, None)


def hazir_degilim(ogrenci):
    HAZIR.pop(ogrenci, None)
    d = davet_bul(ogrenci)
    if d:
        _kapat(d, ogrenci)
        eslestir()


def davet_yanit(ogrenci, davet_id, kabul):
    d = DAVETLER.get(davet_id)
    if not d or ogrenci not in (d["a"], d["b"]):
        raise HamleHatasi("Bu davet artık geçerli değil.")
    if not kabul:
        _kapat(d, ogrenci)
        eslestir()
        return None
    d["onaylar"][ogrenci] = True
    if not (d["onaylar"].get(d["a"]) and d["onaylar"].get(d["b"])):
        return None
    DAVETLER.pop(davet_id, None)
    for i in (d["a"], d["b"]):
        HAZIR.pop(i, None)
        KAPANIS.pop(i, None)
    o = oturum.olustur(d["a"], d["b"], d["tip"])
    o["canli"] = True
    return o


# ---------- Oyun kodu ----------


def _eski_kodlari_sil():
    simdi = time.monotonic()
    for k in [k for k, v in KODLAR.items() if simdi - v["zaman"] > KOD_OMRU_SN]:
        KODLAR.pop(k, None)


def kod_olustur(sahip=None):
    _eski_kodlari_sil()
    if sahip and engine.kesifte(state.SINIF[sahip]):
        raise HamleHatasi(ONCE_KESIF)
    while True:
        kod = f"{random.randint(1000, 9999)}"
        if kod not in KODLAR:
            break
    KODLAR[kod] = {"kod": kod, "sahip": sahip, "bekleyen": None, "zaman": time.monotonic()}
    return kod


def koda_katil(ogrenci, kod):
    _eski_kodlari_sil()
    k = KODLAR.get(str(kod).strip())
    if not k:
        raise HamleHatasi(
            "Bu kodu bulamadık. Kodu yeniden yazabilir ya da öğretmenine sorabilirsin."
        )
    if k["sahip"] == ogrenci:
        raise HamleHatasi("Bu kodu sen oluşturdun. Arkadaşının kodu girmesini bekleyebilirsin.")
    ilk = k["sahip"] or k["bekleyen"]
    if not ilk or ilk == ogrenci:
        k["bekleyen"] = ogrenci  # öğretmenin kodu: ikinci kişi gelince davet gider
        return None
    d = davet_olustur(ilk, ogrenci, "kod")
    KODLAR.pop(k["kod"], None)
    return d


def ogretmen_daveti(a, b):
    """Öğretmenin kurduğu ya da onayladığı eşleşme: iki öğrenciye davet gider."""
    return davet_olustur(a, b, "ogretmen")
