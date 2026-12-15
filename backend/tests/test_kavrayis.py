from app.services.kavrayis import Cevap, kavrayis_guncelle

ADIMLAR = ["kuvvet", "carpim", "zincir"]
ON_KOSUL = {"carpim": ["kuvvet"], "zincir": ["kuvvet"]}


def test_dogru_cevap_kavrayisi_artirir():
    harita = kavrayis_guncelle([Cevap("a", "kuvvet", True)] * 3, ADIMLAR, ON_KOSUL)
    assert harita["a"]["kuvvet"] > 0.8


def test_yanlis_cevap_kavrayisi_dusurur():
    harita = kavrayis_guncelle([Cevap("a", "kuvvet", False)] * 3, ADIMLAR, ON_KOSUL)
    assert harita["a"]["kuvvet"] < 0.3


def test_gozlenmeyen_adim_on_kosuldan_tahmin_edilir():
    harita = kavrayis_guncelle([Cevap("a", "kuvvet", False)] * 3, ADIMLAR, ON_KOSUL)
    assert harita["a"]["zincir"] <= harita["a"]["kuvvet"]
