"""Kademeli köprünün öğretmen tarafı.

Aşamalar: 0 Keşif, 1 Isınma, 2 Ders köprüsü, 3 Sınıfa katılım.
- Öğrenciyi programa öğretmen alır (aile ve öğrenci onayıyla; onay akışı sunumda anlatılır).
- Tanıdık akran grubu 1-3 kişidir ve dönüşümlü çalışır; grubu öğretmen belirler.
- Önceki aşamaya dönmek her zaman serbesttir. Her değişiklik zamanı ve gerekçesiyle kayda geçer.
"""

import state

ASAMA_ADLARI = {0: "Keşif", 1: "Isınma", 2: "Ders köprüsü", 3: "Sınıfa katılım"}
EN_FAZLA_TANIDIK = 3


class KademeliHatasi(Exception):
    pass


def asama_degistir(ogrenci_id, yeni, kaynak, gerekce=None):
    """Aşamayı değiştirir ve geçmişe yazar. kaynak: "ogretmen" | "oneri" | "geri_alma"."""
    if yeni not in ASAMA_ADLARI:
        raise KademeliHatasi("Aşama 0 ile 3 arasında olmalı")
    o = state.SINIF[ogrenci_id]
    kp = o["kademeli_program"]
    eski = kp["asama"]
    if eski == yeni:
        return None
    kp["asama"] = yeni
    # Yeni aşamada öğrenci kendi "hazırım"ını yeniden verir.
    o["katilim"]["hazirim"] = False
    if yeni == 0:
        o["katilim"]["kesif_tamam"] = False
    kayit = {
        "ogrenci": ogrenci_id,
        "eski": eski,
        "yeni": yeni,
        "zaman": state.simdi(),
        "kaynak": kaynak,
        "gerekce": (gerekce or "").strip() or None,
    }
    state.ASAMA_GECMISI.append(kayit)
    return kayit


def asama_adim(ogrenci_id, yon, gerekce=None):
    """Öğretmenin "önceki aşamaya dön" ya da "sonraki aşamaya geçir" düğmesi."""
    o = state.SINIF[ogrenci_id]
    kp = o["kademeli_program"]
    if not kp.get("aktif"):
        raise KademeliHatasi("Öğrenci kademeli programda değil")
    hedef = kp["asama"] + (1 if yon == "ileri" else -1)
    if hedef < 0 or hedef > 3:
        raise KademeliHatasi("Bu yönde başka aşama yok")
    return asama_degistir(ogrenci_id, hedef, "ogretmen", gerekce)


def program_ayarla(ogrenci_id, aktif, asama=None, gerekce=None):
    """Programa alır (varsayılan: Aşama 0 Keşif) ya da programdan çıkarır (Aşama 3, olağan akış)."""
    o = state.SINIF[ogrenci_id]
    kp = o["kademeli_program"]
    if aktif and not kp.get("aktif"):
        kp["aktif"] = True
        kp["asama"] = 3  # geçmişte "programa alındı" görünsün diye 3'ten başlatılır
        asama_degistir(
            ogrenci_id,
            0 if asama is None else asama,
            "ogretmen",
            gerekce or "Kademeli programa alındı",
        )
    elif not aktif and kp.get("aktif"):
        asama_degistir(
            ogrenci_id, 3, "ogretmen", gerekce or "Programdan çıktı; olağan akışa katılıyor"
        )
        kp["aktif"] = False
    return kp


def tanidik_ayarla(ogrenci_id, akranlar):
    """Tanıdık akran grubunu kaydeder. Öğrencinin kendisi ve var olmayan kişiler kabul edilmez."""
    temiz = list(dict.fromkeys(akranlar))
    if ogrenci_id in temiz:
        raise KademeliHatasi("Öğrenci kendi tanıdık akranı olamaz")
    bilinmeyen = [a for a in temiz if a not in state.SINIF]
    if bilinmeyen:
        raise KademeliHatasi(f"Bilinmeyen öğrenci: {', '.join(bilinmeyen)}")
    if not 1 <= len(temiz) <= EN_FAZLA_TANIDIK:
        raise KademeliHatasi(f"Tanıdık akran grubu 1 ile {EN_FAZLA_TANIDIK} kişi arasında olmalı")
    state.SINIF[ogrenci_id]["kademeli_program"]["tanidik_akranlar"] = temiz
    return temiz


def gecmis(ogrenci_id):
    return [
        {**k, "eski_ad": ASAMA_ADLARI.get(k["eski"]), "yeni_ad": ASAMA_ADLARI[k["yeni"]]}
        for k in state.ASAMA_GECMISI
        if k["ogrenci"] == ogrenci_id
    ]
