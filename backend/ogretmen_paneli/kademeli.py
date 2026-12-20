"""Kademeli köprünün öğretmen tarafı.

Aşamalar: 0 Keşif, 1 Isınma, 2 Ders köprüsü, 3 Sınıfa katılım.
- Öğrenciyi programa öğretmen alır; aile ve öğrenci onayı olmadan program açılmaz.
  Onay yalnızca "alındı" ve zamanı olarak tutulur; belge ya da gerekçe saklanmaz.
- Tanıdık akran grubu 1-3 kişidir ve dönüşümlü çalışır; grubu öğretmen, akranların
  onayını alarak belirler.
- Geçiş koşulları gecis.py'dedir. Aşama değişince "asama_baslangic" o anki geçmiş
  uzunluğuna çekilir: koşullar yeni aşamanın oturumlarıyla yeniden sayılır.
- Önceki aşamaya dönmek her zaman serbesttir. Her değişiklik zamanı ve gerekçesiyle kayda geçer.
"""

import state

ASAMA_ADLARI = {0: "Keşif", 1: "Isınma", 2: "Ders köprüsü", 3: "Sınıfa katılım"}
EN_FAZLA_TANIDIK = 3


class KademeliHatasi(Exception):
    pass


def asama_degistir(ogrenci_id, yeni, kaynak, gerekce=None, baslangic=None):
    """Aşamayı değiştirir ve geçmişe yazar. kaynak: "ogretmen" | "oneri" | "geri_alma" | "ogrenci".

    baslangic: yeni aşamanın sayılmaya başlayacağı geçmiş sırası. Verilmezse şimdiden
    başlar; bir kararı geri alırken eski aşamanın sayacını korumak için verilir.
    """
    if yeni not in ASAMA_ADLARI:
        raise KademeliHatasi("Aşama 0 ile 3 arasında olmalı")
    o = state.SINIF[ogrenci_id]
    kp = o["kademeli_program"]
    eski = kp["asama"]
    if eski == yeni:
        return None
    kp["asama"] = yeni
    onceki_baslangic = kp.get("asama_baslangic", 0)
    kp["asama_baslangic"] = len(state.GECMIS) if baslangic is None else baslangic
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
        "onceki_baslangic": onceki_baslangic,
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


def program_ayarla(
    ogrenci_id, aktif, asama=None, gerekce=None, aile_onayi=False, ogrenci_onayi=False
):
    """Programa alır (varsayılan: Aşama 0 Keşif) ya da programdan çıkarır (Aşama 3, olağan akış).

    Programa almak için aile ve öğrenci onayının alındığı işaretlenmelidir.
    """
    o = state.SINIF[ogrenci_id]
    kp = o["kademeli_program"]
    if aktif and not kp.get("aktif"):
        if not (aile_onayi and ogrenci_onayi):
            raise KademeliHatasi(
                "Kademeli programa almak için aile ve öğrencinin onayı alınmış olmalı"
            )
        kp["onay"] = {"aile": True, "ogrenci": True, "zaman": state.simdi()}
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


def tanidik_ayarla(ogrenci_id, akranlar, akran_onayi=False):
    """Tanıdık akran grubunu kaydeder. Öğrencinin kendisi ve var olmayan kişiler kabul edilmez.

    Akran da gönüllüdür: seçilen arkadaşların onayı alınmadan grup kaydedilmez.
    """
    temiz = list(dict.fromkeys(akranlar))
    if ogrenci_id in temiz:
        raise KademeliHatasi("Öğrenci kendi tanıdık akranı olamaz")
    bilinmeyen = [a for a in temiz if a not in state.SINIF]
    if bilinmeyen:
        raise KademeliHatasi(f"Bilinmeyen öğrenci: {', '.join(bilinmeyen)}")
    if not 1 <= len(temiz) <= EN_FAZLA_TANIDIK:
        raise KademeliHatasi(f"Tanıdık akran grubu 1 ile {EN_FAZLA_TANIDIK} kişi arasında olmalı")
    if not akran_onayi:
        raise KademeliHatasi("Tanıdık akran grubunu kaydetmek için akranların onayı alınmış olmalı")
    kp = state.SINIF[ogrenci_id]["kademeli_program"]
    kp["tanidik_akranlar"] = temiz
    kp["akran_onayi"] = {"akranlar": temiz, "zaman": state.simdi()}
    return temiz


def gecmis(ogrenci_id):
    return [
        {**k, "eski_ad": ASAMA_ADLARI.get(k["eski"]), "yeni_ad": ASAMA_ADLARI[k["yeni"]]}
        for k in state.ASAMA_GECMISI
        if k["ogrenci"] == ogrenci_id
    ]
