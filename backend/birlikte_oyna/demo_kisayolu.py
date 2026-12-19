"""Sunum için demo kısayolu: istenen adıma doğrudan geçer.

Demo her seferinde baştan kurulur ve önceki adımlar gerçek kurallarla, gerçek
hamlelerle tamamlanır (kestirme veri yazılmaz). Böylece atlanan adımların verisi
de (köprü taşı, karar kaydı, skor değişimi) tutarlı olur.

Yalnızca sunum ve prova içindir; sınıfta kullanılmaz.
"""

import state

from . import eslesme, ogretmen_karari, tercihler
from . import oturum as oturum_modulu
from .ortak import HamleHatasi

DEMO_ACIKLAMASI = (
    "Payları aynı olan iki kesirden paydası küçük olan daha büyüktür. "
    "Çünkü bütün daha az parçaya bölünür ve her parça daha büyük olur."
)

HEDEFLER = ("tercihler", "isinma", "ogretmen_karari", "uzman_istasyonu", "sinif_koprusu")


def _es(ogrenci_id):
    es = eslesme.en_iyi_es(ogrenci_id)
    if not es:
        raise HamleHatasi("Bu öğrenci için eşleşme yok")
    return es


def _isinmayi_oyna(a, b):
    o = oturum_modulu.olustur(a, b, "isinma")
    ilk = o["sira"]
    ikinci = b if ilk == a else a
    # İki öğrenci de birer ipucu paylaşır, sonra doğru cevap verilir.
    oturum_modulu.hamle(o, ilk, "ipucu_paylas", o["ipuclari"][ilk][0]["id"])
    oturum_modulu.hamle(o, ikinci, "ipucu_paylas", o["ipuclari"][ikinci][0]["id"])
    oturum_modulu.hamle(o, ilk, "anlama_kontrolu", o["oyun"]["dogru"])
    tercihler.hazirim_ayarla(a, True)  # öğrenci başarı kartındaki "Hazırım" düğmesine basar
    return o


def _asamayi_onayla(ogrenci_id):
    oneri = next(
        (x for x in ogretmen_karari.bekleyenler(ogrenci_id) if x["tur"] == "asama_gecisi"), None
    )
    if oneri:
        ogretmen_karari.karar_ver(oneri["id"], "uygula", "Demo: ısınma oyunları iyi geçti")


def _uzmani_oyna(o):
    anl, ogr = o["odak"]["anlatan"], o["odak"]["ogrenen"]
    oturum_modulu.hamle(o, anl, "aciklama", DEMO_ACIKLAMASI)
    oturum_modulu.hamle(o, ogr, "hazir_cumle", "Anladım.")
    oturum_modulu.hamle(o, ogr, "ortak_gorev", o["kart"]["ortak_gorev"]["dogru"])
    oturum_modulu.hamle(o, ogr, "anlama_kontrolu", o["kart"]["anlama_kontrolu"]["dogru"])


def git(hedef, ogrenci_id="P7"):
    """Demoyu baştan kurar ve hedef adıma kadar ilerletir. Açık oturumun id'sini döner."""
    if hedef not in HEDEFLER:
        raise HamleHatasi(f"Bilinmeyen adım: {hedef}")
    state.reset()
    if hedef == "tercihler":
        return {"hedef": hedef, "oturum": None}

    es = _es(ogrenci_id)
    if hedef == "isinma":
        o = oturum_modulu.olustur(ogrenci_id, es, "isinma")
        return {"hedef": hedef, "oturum": o["id"]}

    o = _isinmayi_oyna(ogrenci_id, es)
    if hedef == "ogretmen_karari":
        return {"hedef": hedef, "oturum": o["id"]}

    _asamayi_onayla(ogrenci_id)
    o = oturum_modulu.olustur(ogrenci_id, es)
    if hedef == "uzman_istasyonu":
        return {"hedef": hedef, "oturum": o["id"]}

    _uzmani_oyna(o)
    return {"hedef": hedef, "oturum": o["id"]}
