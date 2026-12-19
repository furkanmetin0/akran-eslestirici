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

from .ortak import HamleHatasi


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
    if karar == "uygula" and oneri["tur"] == "asama_gecisi":
        o = state.SINIF[oneri["ogrenci"]]
        kp = o["kademeli_program"]
        etki = {"ogrenci": o["id"], "eski_asama": kp["asama"], "yeni_asama": kp["asama"] + 1}
        kp["asama"] += 1
        o["katilim"]["hazirim"] = False  # yeni aşamada öğrenci yeniden "hazırım" der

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
        o = state.SINIF[kayit["etki"]["ogrenci"]]
        o["kademeli_program"]["asama"] = kayit["etki"]["eski_asama"]
        o["katilim"]["hazirim"] = True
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
        mesaj = (
            f"Öğretmenin onayladı: artık Aşama {kp['asama']}. Bir sonraki oturum uzman istasyonu."
        )
    elif son:
        durum = "ertelendi"
        mesaj = "Öğretmenin şimdilik bu aşamada devam etmeyi seçti. Isınma oyunlarına devam."
    elif kp.get("aktif") and kp["asama"] < 3:
        durum = "gerekmiyor"
        mesaj = (
            "Henüz karar zamanı değil. Isınma oyunları tamamlanıp koşullar sağlanınca "
            "öğretmene aşama geçişi önerisi gelir."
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
