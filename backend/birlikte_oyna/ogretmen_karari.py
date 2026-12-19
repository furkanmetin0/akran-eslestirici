"""Adım 3: Öğretmen kararı.

Sistem öneri yapar, kararı her zaman öğretmen verir. Öneriler ogretmen.py'deki
açık kurallardan gelir (örneğin: 3 oturum, en çok 1 mola, öğrenci "hazırım" dedi).

Bu modül:
- kararı uygular (aşama geçişi onaylanınca öğrencinin aşaması bir artar),
- her kararı zamanı ve isteğe bağlı gerekçesiyle kayda geçirir,
- son kararı geri almaya izin verir (yanlış tıklama ya da fikir değişikliği),
- Birlikte Oyna ekranına bir öğrenci için bekleyen kararları söyler.
"""

import ogretmen
import state
from ogretmen_paneli import kademeli

from .ortak import HamleHatasi

# Öğrenciye gösterilen kısa cümleler: aşamaya göre bir sonraki oturum ne olacak.
SONRAKI = {
    1: "Bir sonraki oturum ısınma oyunu.",
    2: "Bir sonraki oturum uzman istasyonu.",
    3: "Artık sınıfın olağan akran oturumlarına katılıyorsun.",
}
DEVAM = {
    0: "Keşfe devam.",
    1: "Isınma oyunlarına devam.",
    2: "Uzman istasyonlarına devam.",
}


def bekleyenler(ogrenci_id=None):
    """Karar bekleyen öneriler; ogrenci_id verilirse yalnızca o öğrenciyle ilgili olanlar."""
    hepsi = ogretmen.oneriler()
    if ogrenci_id is None:
        return hepsi
    return [x for x in hepsi if x["ogrenci"] == ogrenci_id]


def gecmis(ogrenci_id=None):
    """Verilmiş kararlar, en yenisi başta."""
    kayitlar = [
        k for k in state.KARAR_GECMISI if ogrenci_id is None or k["oneri"]["ogrenci"] == ogrenci_id
    ]
    return list(reversed(kayitlar))


def karar_ver(oneri_id, karar, gerekce=None):
    """Öneriye "uygula" ya da "yok_say" der. Öneri yoksa ya da karar verildiyse None döner."""
    oneri = next((x for x in ogretmen.oneriler() if x["id"] == oneri_id), None)
    if not oneri:
        return None

    etki = None
    if karar == "uygula" and oneri["tur"] in ("asama_gecisi", "sik_mola"):
        o = state.SINIF[oneri["ogrenci"]]
        kp = o["kademeli_program"]
        yon = 1 if oneri["tur"] == "asama_gecisi" else -1
        if kp.get("aktif") and 0 <= kp["asama"] + yon <= 3:
            etki = {"ogrenci": o["id"], "eski_asama": kp["asama"], "yeni_asama": kp["asama"] + yon}
            # Yeni aşamada öğrenci kendi "hazırım"ını yeniden verir (asama_degistir sıfırlar).
            etki["eski_baslangic"] = kp.get("asama_baslangic", 0)
            kademeli.asama_degistir(
                o["id"], etki["yeni_asama"], "oneri", gerekce or oneri["dayanak"]
            )

    state.KARARLAR[oneri_id] = karar
    kayit = {
        "no": len(state.KARAR_GECMISI) + 1,
        "oneri": oneri,
        "karar": karar,
        "gerekce": (gerekce or "").strip() or None,
        "etki": etki,
        "zaman": state.simdi(),
        "geri_alindi": False,
    }
    state.KARAR_GECMISI.append(kayit)
    return {"oneri": oneri, "karar": karar, "kayit": kayit}


def geri_al():
    """Geri alınmamış son kararı geri alır: öneri tekrar listeye döner, aşama eski haline gelir."""
    kayit = next((k for k in reversed(state.KARAR_GECMISI) if not k["geri_alindi"]), None)
    if not kayit:
        raise HamleHatasi("Geri alınacak karar yok")
    if kayit["etki"]:
        e = kayit["etki"]
        kademeli.asama_degistir(
            e["ogrenci"],
            e["eski_asama"],
            "geri_alma",
            "Öğretmen kararı geri aldı",
            baslangic=e.get("eski_baslangic"),
        )
        if kayit["oneri"]["tur"] == "asama_gecisi":
            # Öneri tekrar görünsün: öğrencinin "hazırım"ı ve tamamladığı keşif geri gelir.
            k = state.SINIF[e["ogrenci"]]["katilim"]
            k["hazirim"] = True
            if e["eski_asama"] == 0:
                k["kesif_tamam"] = True
    state.KARARLAR.pop(kayit["oneri"]["id"], None)
    kayit["geri_alindi"] = True
    return kayit


def ozet(ogrenci_id):
    """Birlikte Oyna ekranındaki "Öğretmen kararı" adımının içeriği."""
    o = state.SINIF[ogrenci_id]
    kp = o["kademeli_program"]
    bekleyen = [x for x in bekleyenler(ogrenci_id) if x["tur"] == "asama_gecisi"]
    son = next((k for k in gecmis(ogrenci_id) if not k["geri_alindi"]), None)
    if bekleyen:
        durum = "bekliyor"
        mesaj = "Öğretmenin, oturumlara bakıp bir sonraki aşamaya geçmeye karar verecek."
    elif son and son["karar"] == "uygula":
        durum = "onaylandi"
        mesaj = f"Öğretmenin onayladı: artık Aşama {kp['asama']}. {SONRAKI.get(kp['asama'], '')}"
    elif son:
        durum = "ertelendi"
        mesaj = "Öğretmenin şimdilik bu aşamada devam etmeyi seçti. " + DEVAM.get(kp["asama"], "")
    elif kp.get("aktif") and kp["asama"] < 3:
        durum = "gerekmiyor"
        mesaj = (
            "Henüz karar zamanı değil. Koşullar sağlanınca öğretmene aşama geçişi önerisi gelir."
        )
    else:
        durum = "gerekmiyor"
        mesaj = "Bu öğrenci kademeli programda değil; öğretmen kararı gerekmiyor."
    return {
        "ogrenci": ogrenci_id,
        "durum": durum,
        "mesaj": mesaj,
        "asama": kp["asama"] if kp.get("aktif") else None,
        "bekleyen": bekleyen,
        "son_karar": son,
    }
