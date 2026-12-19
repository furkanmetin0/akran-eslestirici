"""Sınıfa açılma: kademeli programdaki öğrencinin tanıdık akranlardan sınıfın geri kalanına geçişi.

Karar kuralları gecis.py'dedir (Aşama 2 → 3). Bu dosya üç şey yapar:
- Öğrencinin kendi panelinde gördüğü "Sınıfa açılma" ilerlemesini hazırlar. Sayılar yalnızca
  prova ve oturum sonuçlarından gelir; tanı, "Nasıl hissediyorum?" seçimi ya da mola karara girmez.
- Öğretmene "ilk yeni arkadaş" adaylarını açık bir kuralla sıralar: tanıdık grubun dışında,
  kademeli programın ilk üç aşamasında olmayan ve eşleştirme skoru pozitif sınıf arkadaşları.
- Öğretmenin seçtiği ilk yeni arkadaşı kaydeder; eşleştirme motoru Aşama 3'te bu ikiliye
  öncelik verir.

Öneriyi sistem yapar, karar her zaman öğretmenindir. Önceki aşamaya dönmek her zaman serbesttir.
"""

import engine
import state
from hazirlik import ilerleme as hazirlik_ilerleme

from . import gecis

EN_FAZLA_ADAY = 3


def _basarili(ogrenci_id, tip, yalniz=None):
    """Öğrencinin bu tipteki başarılı oturumları; yalniz verilirse yalnızca o arkadaşlarla."""
    return sum(
        1
        for k in state.GECMIS
        if ogrenci_id in k["ogrenciler"]
        and k["tip"] == tip
        and k["basarili"]
        and (yalniz is None or any(x in yalniz for x in k["ogrenciler"] if x != ogrenci_id))
    )


def _adim(ad, deger, hedef):
    return {"ad": ad, "deger": deger, "hedef": hedef, "tamam": deger >= hedef}


def ilerleme(ogrenci_id):
    """Öğrencinin panelindeki "Sınıfa açılma" kartı: adımlar, sıradaki adım ve durum.

    durum: "programda_degil" | "yolda" | "onay_bekliyor" | "acildi"
    """
    o = state.SINIF[ogrenci_id]
    kp = o["kademeli_program"]
    if not kp.get("aktif"):
        return {"ogrenci": ogrenci_id, "durum": "programda_degil", "asama": None, "adimlar": []}

    tanidik = kp.get("tanidik_akranlar", [])
    adimlar = [
        _adim(
            "Anlatma provası",
            hazirlik_ilerleme.sayilar(ogrenci_id)["anlatma"],
            gecis.ANLATMA_EN_AZ_PROVA,
        ),
        _adim(
            "Tanıdık arkadaşla ısınma",
            _basarili(ogrenci_id, "isinma", tanidik),
            gecis.ISINMA_EN_AZ_OTURUM,
        ),
        _adim(
            "Ders köprüsü oturumu",
            _basarili(ogrenci_id, "uzman_istasyonu", tanidik),
            gecis.KOPRU_EN_AZ_OTURUM,
        ),
    ]
    asama = kp["asama"]
    bekleyen = any(
        x["tur"] == "asama_gecisi" and x["ogrenci"] == ogrenci_id and asama == 2
        for x in _oneriler()
    )
    if asama >= 3:
        durum = "acildi"
    elif bekleyen:
        durum = "onay_bekliyor"
    else:
        durum = "yolda"

    eksik = next((a for a in adimlar if not a["tamam"]), None)
    if durum == "acildi":
        siradaki = "Sınıftan arkadaşlarla çalışabilirsin. Tanıdık arkadaşlarına dönmek de serbest."
    elif durum == "onay_bekliyor":
        siradaki = (
            "Öğretmeninin onayı bekleniyor. Acele yok, tanıdık arkadaşlarınla devam edebilirsin."
        )
    elif eksik:
        kalan = eksik["hedef"] - eksik["deger"]
        siradaki = f"Sıradaki: {kalan} {eksik['ad'].lower()} daha."
    elif asama < 2:
        siradaki = "Bu adımlar tamam. Önce ders köprüsü aşamasına geçmen gerekiyor."
    else:
        siradaki = 'Bu adımlar tamam. Hazır olduğunda "Hazırım" de; öneri öğretmenine gider.'

    yeni = kp.get("ilk_yeni_arkadas")
    return {
        "ogrenci": ogrenci_id,
        "durum": durum,
        "asama": asama,
        "adimlar": adimlar,
        "siradaki": siradaki,
        "aciklama": (
            "Sistem yalnızca prova ve oturum sayılarına bakar. Tanı ya da "
            '"Nasıl hissediyorum?" seçimi karara girmez. Son karar öğretmenindir.'
        ),
        "ilk_yeni_arkadas": (
            {"id": yeni, "ad": state.SINIF[yeni]["ad"]} if yeni and yeni in state.SINIF else None
        ),
    }


def _oneriler():
    import ogretmen  # döngüsel içe aktarmayı önler: ogretmen.py gecis.py'yi kullanır

    return ogretmen.oneriler()


def _bulunma(adimlar):
    """M1'de, M3'te; birden çok adımda son adımın eki kullanılır (M1, M3'te)."""
    son = adimlar[-1]
    ek = "te" if son[-1] in "345" else "de"  # üç, dört, beş sert; bir, iki yumuşak
    return f"{', '.join(adimlar)}'{ek}"


def _ayrilma(ad):
    """Deniz'den, Ada'dan, Furkan'dan."""
    sesliler = [h for h in ad.lower() if h in "aıoueiöü"]
    unlu = "a" if sesliler and sesliler[-1] in "aıou" else "e"
    unsuz = "t" if ad[-1].lower() in "fstkçşhp" else "d"
    return f"{ad}'{unsuz}{unlu}n"


def _aday_nedeni(A, B, a_ogrenir, b_ogrenir):
    """Öğretmene gösterilen kısa gerekçe. Yalnızca öğretmen panelinde görünür."""
    parcalar = []
    if a_ogrenir:
        parcalar.append(f"{_bulunma(a_ogrenir)} güçlü")
    if b_ogrenir:
        parcalar.append(f"{_bulunma(b_ogrenir)} {_ayrilma(A['ad'])} öğrenebilir")
    if B["tercih_profili"].get("iletisim") == "yazili":
        parcalar.append("yazarak konuşmayı seçmiş")
    return " · ".join(parcalar)


def yeni_arkadas_adaylari(ogrenci_id):
    """İlk yeni arkadaş adayları, en uygun başta. Kural: tanıdık grubun dışında, kademeli
    programın 0-2. aşamasında olmayan ve eşleştirme skoru pozitif sınıf arkadaşları."""
    A = state.SINIF[ogrenci_id]
    tanidik = set(A["kademeli_program"].get("tanidik_akranlar", []))
    adaylar = []
    for B in state.SINIF.values():
        if B["id"] == ogrenci_id or B["id"] in tanidik or engine.kademeli(B):
            continue
        skor, a_og, b_og = engine.cift_skoru(A, B)
        if skor <= 0:
            continue
        adaylar.append(
            {
                "id": B["id"],
                "ad": B["ad"],
                "skor": skor,
                "iki_yonlu": bool(a_og and b_og),
                "neden": _aday_nedeni(A, B, a_og, b_og),
            }
        )
    adaylar.sort(key=lambda x: (x["iki_yonlu"], x["skor"]), reverse=True)
    return adaylar[:EN_FAZLA_ADAY]


def ilk_arkadas_ayarla(ogrenci_id, arkadas_id):
    """Öğretmenin seçtiği ilk yeni arkadaşı kaydeder; önceki değeri döndürür (geri alma için)."""
    kp = state.SINIF[ogrenci_id]["kademeli_program"]
    onceki = kp.get("ilk_yeni_arkadas")
    kp["ilk_yeni_arkadas"] = arkadas_id
    return onceki
