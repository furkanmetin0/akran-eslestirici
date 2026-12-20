"""Adım 4: Uzman istasyonu.

Bir adımda güçlü olan öğrenci (anlatan), o adımda açığı olan arkadaşına
(öğrenen) anlatır. Akış:

1. Diyalog kartı: "Şimdi sen anlat / sor / göster / söyle" hamleleri.
   Kart yapay zekâdan gelir; 8 saniyede gelmezse hazır kart kullanılır.
2. Açıklama: anlatan kendi cümleleriyle yazar (ya da söyler).
3. Ortak görev: ikisi birlikte, öğrencinin dünyasından bir soru çözer.
   Yanlış cevap can götürmez; tekrar denenir.
4. Anlama kontrolü: öğrenen kısa bir soruyu tek başına cevaplar.
   Doğruysa öğrenenin skoru artar ve köprüye taş eklenir.
   Yanlışsa ipucu açılır.
"""

import ai
import state

from . import sinif_koprusu
from .ortak import HamleHatasi, secim_numarasi, sira_gec, sure_saniye

PUAN_ARTISI = 0.25
EN_KISA_ACIKLAMA = 10  # karakter: "Anladım." gibi tek kelimelik açıklama yerine tam bir cümle


def _tema_gorevi(adim, tema):
    """Öğrencinin dünyasına uygun ortak görev (hazır içerik)."""
    return (state.ORTAK_GOREVLER.get(adim) or {}).get(tema)


def kur(oturum, odak, tema):
    """Diyalog kartını hazırlar, sırayı anlatana verir."""
    if not odak:
        raise HamleHatasi("Bu ikili için uzman istasyonu adımı yok")
    anl = state.SINIF[odak["anlatan"]]
    kart, kaynak = ai.kopru_karti(
        {
            "anlatan": anl["id"],
            "ogrenen": odak["ogrenen"],
            "adim": odak["adim"],
            "adim_adi": state.ADIM_ADLARI[odak["adim"]],
            "ilgi_alani": tema,
            "iletisim": anl["tercih_profili"]["iletisim"],
            "sade_mod": anl["tercih_profili"]["sade_mod"],
        }
    )
    if kaynak == "yedek":
        # Hazır kartın ortak görevi temaya uyarlanır; yapay zekâ kartı zaten temaya göre yazılır.
        gorev = _tema_gorevi(odak["adim"], tema)
        if gorev:
            kart["ortak_gorev"] = dict(gorev)
    oturum["kart"], oturum["kart_kaynagi"] = kart, kaynak
    oturum["sira"] = odak["anlatan"]
    oturum["uzman"] = {"ortak_gorev_deneme": 0, "anlama_deneme": 0}


def gizle(gorunum, ipucu_acildi):
    """Doğru cevapları ve henüz açılmamış ipucunu görünümden çıkarır."""
    if "kart" in gorunum:
        gorunum["kart"]["ortak_gorev"].pop("dogru", None)
        gorunum["kart"]["anlama_kontrolu"].pop("dogru", None)
        if not ipucu_acildi:
            gorunum["kart"]["anlama_kontrolu"].pop("ipucu", None)


def hamle(oturum, ogrenci, tur, deger):
    """Uzman istasyonu hamlesini uygular. Oturum bitmeliyse True döner."""
    odak = oturum["odak"]
    kayit = oturum["uzman"]

    if tur == "aciklama":
        if ogrenci != odak["anlatan"]:
            raise HamleHatasi("Açıklamayı anlatan öğrenci yazar")
        metin = str(deger or "").strip()
        if len(metin) < EN_KISA_ACIKLAMA:
            raise HamleHatasi("Açıklaman biraz daha uzun olsun: en az bir tam cümle yaz.")
        oturum["aciklama"] = metin
        sira_gec(oturum, ogrenci)  # açıklama bitince söz öğrenende
    elif tur == "hazir_cumle":
        metin = str(deger or "").strip()
        if not metin:
            raise HamleHatasi("Boş cümle gönderilemez")
        oturum["paylasilan"].append({"ogrenci": ogrenci, "metin": metin, "tur": "cumle"})
        sira_gec(oturum, ogrenci)  # cümleyi gönderen sözü arkadaşına bırakır
    elif tur == "sira_gec":
        sira_gec(oturum, ogrenci)
    elif tur == "ortak_gorev":
        gorev = oturum["kart"]["ortak_gorev"]
        secim = secim_numarasi(deger)
        if not 0 <= secim < len(gorev["secenekler"]):
            raise HamleHatasi("Böyle bir seçenek yok")
        kayit["ortak_gorev_deneme"] += 1
        oturum["ortak_gorev"] = {
            "ogrenci": ogrenci,
            "cevap": secim,
            "dogru_mu": secim == gorev["dogru"],
        }
    elif tur == "anlama_kontrolu":
        if ogrenci != odak["ogrenen"]:
            raise HamleHatasi("Anlama kontrolünü öğrenen öğrenci yapar")
        soru = oturum["kart"]["anlama_kontrolu"]
        secim = secim_numarasi(deger)
        if not 0 <= secim < len(soru["secenekler"]):
            raise HamleHatasi("Böyle bir seçenek yok")
        kayit["anlama_deneme"] += 1
        dogru = secim == soru["dogru"]
        oturum["anlama_kontrolu"] = {"cevap": secim, "dogru_mu": dogru}
        if not dogru:
            oturum["ipucu_acildi"] = True  # yanlış cevap can götürmez, ipucu açar
        return dogru
    else:
        raise HamleHatasi(f"Uzman istasyonunda bu hamle yok: {tur}")
    return False


def bitir(oturum):
    """Anlama kontrolü doğru: skor artar, köprüye taş eklenir, oturumun özeti çıkarılır."""
    odak = oturum["odak"]
    ogr, adim = state.SINIF[odak["ogrenen"]], odak["adim"]
    eski = ogr["skorlar"][adim]
    ogr["skorlar"][adim] = round(min(1.0, eski + PUAN_ARTISI), 2)
    oturum["skor_degisimi"] = {
        "ogrenci": ogr["id"],
        "adim": adim,
        "eski": eski,
        "yeni": ogr["skorlar"][adim],
    }

    oturum["kopru_tasi"] = True
    tas = sinif_koprusu.tas_ekle(odak["anlatan"], odak["ogrenen"], adim, oturum["id"])

    kayit = oturum["uzman"]
    oturum["ozet"] = {
        "adim_adi": state.ADIM_ADLARI[adim],
        "ortak_gorev_deneme": kayit["ortak_gorev_deneme"],
        "anlama_deneme": kayit["anlama_deneme"],
        "ilk_denemede": kayit["anlama_deneme"] == 1,
        "sure_saniye": sure_saniye(oturum["baslangic"]),
        "tas_no": tas["no"],
        "mesaj": (
            f"{state.SINIF[odak['anlatan']]['ad']} anlattı, {ogr['ad']} öğrendi. "
            f"Köprüye {tas['no']}. taş eklendi."
        ),
    }
