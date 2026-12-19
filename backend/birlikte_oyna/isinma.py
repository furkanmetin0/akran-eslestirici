"""Adım 2: Isınma oyunu "Yarım harita".

Kademeli köprünün 1. aşamasındaki öğrenci, tanıdık bir akranıyla matematik
yükü olmayan kısa bir oyun oynar. Amaç ders değil, birlikte çalışmaya ısınmak.

Kurallar:
- Haritanın ipuçları ikiye bölünmüştür; tek başına kimse cevabı bulamaz.
- Öğrenciler sırayla ipucu ya da hazır cümle paylaşır; her paylaşım sırayı arkadaşa verir.
- Cevabı ikisinden biri verebilir. Yanlış cevap can götürmez; ipuçlarına
  yeniden bakmaya davet eder.
- Oyun öğrencinin seçtiği dünyadan gelir; aynı ikili aynı oyunu tekrar oynamaz.
"""

import copy

import state

from .ortak import HamleHatasi, ikili_anahtari, secim_numarasi, sira_gec, sure_saniye


def oyunlar(tema=None):
    """Oyun listesi (cevaplar ve ipuçları olmadan); öğretmen ve tanıtım için."""
    return [
        {"id": g["id"], "tema": g["tema"], "ad": g["ad"], "hedef": g["hedef"]}
        for g in state.ISINMA_OYUNLARI
        if tema is None or g["tema"] == tema
    ]


def oyun_sec(tema, a_id, b_id, ters=False):
    """İkilinin bu temadaki henüz oynamadığı ilk oyunu seçer; hepsi oynandıysa baştan başlar.

    ters=True: oyunlar sondan başa dolaşılır. Hazırlık köşesindeki prova bunu kullanır;
    böylece prova, öğrencinin akranıyla oynayacağı ilk oyunla aynı olmaz.
    """
    anahtar = ikili_anahtari(a_id, b_id)
    oynanan = state.OYNANAN_OYUNLAR.setdefault(anahtar, [])
    temadakiler = [g for g in state.ISINMA_OYUNLARI if g["tema"] == tema] or state.ISINMA_OYUNLARI
    if ters:
        temadakiler = list(reversed(temadakiler))
    oyun = next((g for g in temadakiler if g["id"] not in oynanan), temadakiler[0])
    oynanan.append(oyun["id"])
    return copy.deepcopy(oyun)


def oyun_onizle(tema, a_id, b_id):
    """oyun_sec'in seçeceği oyunu kayıt yapmadan döner: davet kartı oyunu önceden gösterir."""
    oynanan = state.OYNANAN_OYUNLAR.get(ikili_anahtari(a_id, b_id), [])
    temadakiler = [g for g in state.ISINMA_OYUNLARI if g["tema"] == tema] or state.ISINMA_OYUNLARI
    return next((g for g in temadakiler if g["id"] not in oynanan), temadakiler[0])


def kur(oturum, tema):
    """Isınma oturumuna oyunu ve öğrencilere ait ipuçlarını yerleştirir."""
    a_id, b_id = oturum["ogrenciler"]
    oyun = oyun_sec(tema, a_id, b_id)
    oturum["oyun"] = oyun
    # İpucunun ilk yarısı sırayı başlatan öğrenciye verilir.
    ilk, ikinci = (a_id, b_id) if oturum["sira"] == a_id else (b_id, a_id)
    oturum["ipuclari"] = {ilk: oyun["ipuclari_a"], ikinci: oyun["ipuclari_b"]}
    oturum["isinma"] = {"deneme": 0, "yanlis_secimler": []}


def gizle(gorunum):
    """Cevabı ve öteki öğrencinin ipuçlarını görünümden çıkarır."""
    if "oyun" in gorunum:
        for alan in ("dogru", "ipuclari_a", "ipuclari_b", "eleyenler"):
            gorunum["oyun"].pop(alan, None)


def _paylasan_ogrenciler(oturum):
    return {p["ogrenci"] for p in oturum["paylasilan"]}


def hamle(oturum, ogrenci, tur, deger):
    """Isınma hamlesini uygular. Bitirme gerekiyorsa True döner."""
    if tur == "ipucu_paylas":
        ipucu = next((i for i in oturum["ipuclari"].get(ogrenci, []) if i["id"] == deger), None)
        if not ipucu:
            raise HamleHatasi("Geçersiz ipucu")
        if any(p["metin"] == ipucu["metin"] for p in oturum["paylasilan"]):
            raise HamleHatasi("Bu ipucunu zaten paylaştın")
        oturum["paylasilan"].append({"ogrenci": ogrenci, "metin": ipucu["metin"], "tur": "ipucu"})
        sira_gec(oturum, ogrenci)  # paylaşan sırayı arkadaşına verir
    elif tur == "hazir_cumle":
        metin = str(deger or "").strip()
        if not metin:
            raise HamleHatasi("Boş cümle gönderilemez")
        oturum["paylasilan"].append({"ogrenci": ogrenci, "metin": metin, "tur": "cumle"})
        sira_gec(oturum, ogrenci)
    elif tur == "sira_gec":
        sira_gec(oturum, ogrenci)
    elif tur == "anlama_kontrolu":
        secim = secim_numarasi(deger)
        if not 0 <= secim < len(oturum["oyun"]["secenekler"]):
            raise HamleHatasi("Böyle bir seçenek yok")
        kayit = oturum["isinma"]
        kayit["deneme"] += 1
        dogru = secim == oturum["oyun"]["dogru"]
        oturum["anlama_kontrolu"] = {"cevap": secim, "dogru_mu": dogru, "ogrenci": ogrenci}
        if not dogru:
            kayit["yanlis_secimler"].append(secim)
        return dogru
    else:
        raise HamleHatasi(f"Isınma oyununda bu hamle yok: {tur}")
    return False


def bitir(oturum):
    """Oyun bitti: yol haritasında yeni istasyon açılır, oyunun özeti çıkarılır."""
    oturum["yeni_istasyon"] = True
    kayit = oturum["isinma"]
    paylasan = _paylasan_ogrenciler(oturum)
    oturum["ozet"] = {
        "deneme": kayit["deneme"],
        "paylasilan_ipucu": sum(1 for p in oturum["paylasilan"] if p.get("tur") == "ipucu"),
        "iki_taraf_paylasti": len(paylasan) == 2,
        "sure_saniye": sure_saniye(oturum["baslangic"]),
        "mesaj": "İpuçlarınızı birleştirdiniz ve birlikte buldunuz."
        if len(paylasan) == 2
        else "Doğru yeri buldunuz. Bir dahakine ikiniz de ipucu paylaşırsanız daha kolay olur.",
    }
