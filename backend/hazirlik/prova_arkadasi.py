"""İstasyon 2: Isınma provası. "Yarım harita" kurallı bir prova arkadaşıyla oynanır.

Prova arkadaşı bir bilgisayar programıdır; yapay zekâ kullanmaz, internetsiz çalışır ve
aynı girdiye hep aynı yanıtı verir. Hiçbir zaman cevabı söylemez, öğrencinin yerine seçmez.

Kurallar:
- Öğrenci ipuclari_a'yı, prova arkadaşı ipuclari_b'yi alır; ilk sıra öğrencinindir.
- Öğrenci ipucu ya da hazır cümle paylaşınca sıra prova arkadaşına geçer. Prova arkadaşı
  paylaşmadığı bir ipucu varsa onu paylaşır; yoksa "Sen seç" der. Sıra öğrenciye döner.
- Cevap sıradan bağımsızdır. Doğruysa prova biter ve sayılır. Yanlışsa oturum bitmez:
  o seçeneği eleyen ipucu vurgulanır; o ipucu prova arkadaşında ve henüz paylaşılmadıysa
  prova arkadaşı onu paylaşır.
- Mola, devam ve "Bugünlük bitir" her an mümkündür. Bitirilen prova sayılmaz.
- Öğrenci serbest metin gönderemez: hazır cümleler oyunun listesinden ya da emoji
  kümesinden gelir. Böylece öğrencinin yazdığı hiçbir metin saklanmaz.
"""

import copy

import state
from birlikte_oyna import isinma
from birlikte_oyna.ortak import HamleHatasi, secim_numarasi

from . import ilerleme

PROVA = "PROVA"  # oyun seçiminde prova arkadaşının kimliği
BEKLE_MS = 1200  # arayüz prova arkadaşının yanıtını bu kadar sonra gösterir (hareketsizde 0)

# frontend/src/birlikte-oyna/EmojiDugmeleri.tsx ile aynı: "emoji anlam".
EMOJI_CUMLELERI = (
    "👍 Anladım",
    "🤔 Tekrar anlatır mısın?",
    "✋ Biraz bekle",
    "🙂 Tamam",
    "👉 Senin sıran",
)

ONSOZ = "Benim ipucum şu:"
SEN_SEC = "İpuçlarımızı birleştirelim. Hangi yer olabilir? Sen seç."
TEKRAR_SEC = "Hangi yer olabilir? Sen seç."
DOGRU = "Birlikte bulduk! Akranınla da tam böyle olacak."
YANLIS = "Bir daha bakalım. İpuçlarından birini yeniden okuyalım."
YANLIS_PAYLASIRIM = "Bir daha bakalım. Benim ipuçlarımdan birini paylaşayım."
MOLA = "Tamam, bekliyorum."
DEVAM = "Hoş geldin. Kaldığımız yerden devam edelim."
AYRIL = "Bugünlük bu kadar. İstediğin zaman yeniden deneyebilirsin."

HAMLELER = ("ipucu_paylas", "hazir_cumle", "cevap", "mola", "devam", "ayril")


def olustur(ogrenci_id):
    """Öğrencinin temasından, provada henüz oynamadığı bir oyunla oturum açar."""
    tema = state.SINIF[ogrenci_id]["tercih_profili"]["ilgi_alani"]
    oyun = isinma.oyun_sec(tema, ogrenci_id, PROVA, ters=True)
    hid = f"h{len(state.PROVA_OTURUMLARI) + 1}"
    o = {
        "id": hid,
        "ogrenci": ogrenci_id,
        "oyun": oyun,
        "benim_ipuclarim": oyun["ipuclari_a"],
        "prova_ipuclari": oyun["ipuclari_b"],
        "sira": "ogrenci",
        "paylasilan": [],  # {"kim": "ogrenci" | "prova", "tur": "ipucu" | "cumle", "metin"}
        "cevaplandi": False,
        "mola": False,
        "bitti": False,
        "basarili": False,
        "ayrildi": False,
        "baslangic": state.simdi(),
    }
    state.PROVA_OTURUMLARI[hid] = o
    return o


def bul(hid):
    o = state.PROVA_OTURUMLARI.get(hid)
    if not o:
        raise HamleHatasi("Prova bulunamadı")
    return o


def gorunum(o):
    """Arayüze giden hal: doğru cevap, eleyenler ve prova arkadaşının paylaşmadığı ipuçları yok."""
    oyun = o["oyun"]
    return {
        "id": o["id"],
        "ogrenci": o["ogrenci"],
        "oyun": {k: copy.deepcopy(oyun[k]) for k in ("id", "ad", "hedef", "secenekler")},
        "hazir_cumleler": list(oyun["hazir_cumleler"]),
        "emoji_cumleleri": list(EMOJI_CUMLELERI),
        "benim_ipuclarim": copy.deepcopy(o["benim_ipuclarim"]),
        "paylasilan": copy.deepcopy(o["paylasilan"]),
        "prova_kalan_ipucu": len(_paylasilmamis_prova(o)),
        "sira": o["sira"],
        "mola": o["mola"],
        "bitti": o["bitti"],
        "basarili": o["basarili"],
        "ayrildi": o["ayrildi"],
        "prova_aciklamasi": ilerleme.PROVA_ACIKLAMASI,
    }


def _paylasilan_idler(o):
    return {p.get("ipucu") for p in o["paylasilan"] if p.get("ipucu")}


def _paylasilmamis_prova(o):
    paylasilan = _paylasilan_idler(o)
    return [i for i in o["prova_ipuclari"] if i["id"] not in paylasilan]


def _prova_soyler(o, metin, ipucu=None):
    kayit = {"kim": "prova", "tur": "ipucu" if ipucu else "cumle", "metin": metin}
    if ipucu:
        kayit["ipucu"] = ipucu["id"]
    o["paylasilan"].append(kayit)
    return kayit


def _prova_ipucu_paylasir(o, ipucu):
    return _prova_soyler(o, f"{ONSOZ} {ipucu['metin']}", ipucu)


def _prova_hamlesi(o):
    """Sıra prova arkadaşındayken: bir ipucu paylaşır ya da öğrenciyi seçmeye davet eder."""
    kalan = _paylasilmamis_prova(o)
    if kalan:
        hamle = _prova_ipucu_paylasir(o, kalan[0])
    else:
        hamle = _prova_soyler(o, TEKRAR_SEC if o["cevaplandi"] else SEN_SEC)
    o["sira"] = "ogrenci"
    return hamle


def _yanit(o, prova_hamlesi=None, mesaj=None, vurgu=None):
    return {
        "oturum": gorunum(o),
        "prova_hamlesi": prova_hamlesi,
        "bekle_ms": BEKLE_MS if prova_hamlesi else 0,
        "mesaj": mesaj,
        "vurgu": vurgu,
    }


def hamle(o, tur, deger=None):
    """Öğrencinin hamlesini uygular; prova arkadaşının yanıtı aynı istekte hesaplanır."""
    if tur not in HAMLELER:
        raise HamleHatasi(f"Provada bu hamle yok: {tur}")
    if o["bitti"]:
        raise HamleHatasi("Prova bitti. Yeni bir prova açabilirsin.")

    if tur == "mola":
        o["mola"] = True
        return _yanit(o, _prova_soyler(o, MOLA))
    if tur == "devam":
        o["mola"] = False
        return _yanit(o, _prova_soyler(o, DEVAM))
    if tur == "ayril":
        o["bitti"] = True
        o["ayrildi"] = True
        o["mola"] = False
        return _yanit(o, mesaj=AYRIL)  # bitirilen prova sayılmaz

    if o["mola"]:
        raise HamleHatasi("Mola sürüyor. Hazır olunca Devam et düğmesine bas.")

    if tur == "cevap":
        return _cevap(o, deger)

    if o["sira"] != "ogrenci":
        raise HamleHatasi("Sıra prova arkadaşında")
    if tur == "ipucu_paylas":
        ipucu = next((i for i in o["benim_ipuclarim"] if i["id"] == deger), None)
        if not ipucu:
            raise HamleHatasi("Bu ipucu senin listende yok")
        if ipucu["id"] in _paylasilan_idler(o):
            raise HamleHatasi("Bu ipucunu zaten paylaştın")
        o["paylasilan"].append(
            {"kim": "ogrenci", "tur": "ipucu", "metin": ipucu["metin"], "ipucu": ipucu["id"]}
        )
    else:  # hazir_cumle
        metin = str(deger or "").strip()
        if metin not in o["oyun"]["hazir_cumleler"] and metin not in EMOJI_CUMLELERI:
            raise HamleHatasi("Provada hazır cümlelerden ya da emojilerden birini seç")
        o["paylasilan"].append({"kim": "ogrenci", "tur": "cumle", "metin": metin})
    o["sira"] = "prova"
    return _yanit(o, _prova_hamlesi(o))


def _cevap(o, deger):
    secim = secim_numarasi(deger)
    if not 0 <= secim < len(o["oyun"]["secenekler"]):
        raise HamleHatasi("Böyle bir yer yok")
    o["cevaplandi"] = True
    if secim == o["oyun"]["dogru"]:
        o["bitti"] = True
        o["basarili"] = True
        ilerleme.arttir(o["ogrenci"], "isinma")
        return _yanit(o, mesaj=DOGRU)

    vurgu = o["oyun"]["eleyenler"][str(secim)]
    bekleyen = next((i for i in _paylasilmamis_prova(o) if i["id"] == vurgu), None)
    if bekleyen:
        o["sira"] = "ogrenci"
        return _yanit(o, _prova_ipucu_paylasir(o, bekleyen), mesaj=YANLIS_PAYLASIRIM, vurgu=vurgu)
    return _yanit(o, mesaj=YANLIS, vurgu=vurgu)
