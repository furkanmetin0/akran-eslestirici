from fastapi.testclient import TestClient

from app.eski_iskelet import app
from app.services.eslestirme import Yontem, eslestir, tamamlayicilik

# A zincirde güçlü, çarpımda zayıf; B tam tersi; C her şeyde zayıf
HARITA = {
    "A": {"carpim": 0.1, "zincir": 0.9},
    "B": {"carpim": 0.9, "zincir": 0.1},
    "C": {"carpim": 0.1, "zincir": 0.1},
    "D": {"carpim": 0.9, "zincir": 0.9},
}


def test_tamamlayicilik_karsilikli():
    puan, a_adim, b_adim = tamamlayicilik(HARITA["A"], HARITA["B"])
    assert (a_adim, b_adim) == ("zincir", "carpim")
    assert puan > 0.7


def test_tek_yonlu_ciftin_puani_dusuk():
    puan, _, _ = tamamlayicilik(HARITA["D"], HARITA["C"])  # D öğretir, C hiçbir şey öğretemez
    assert puan < 0.15


def test_tamamlayici_eslestirme_dogru_ciftleri_kurar():
    sonuc = eslestir(HARITA, Yontem.TAMAMLAYICI)
    ciftler = {(e.ogrenci_a, e.ogrenci_b) for e in sonuc.eslesmeler}
    assert ("A", "B") in ciftler
    assert set(sonuc.eslesmeyenler) == {"C", "D"}


def test_kontrol_yontemleri_herkesi_eslestirir():
    for yontem in (Yontem.RASTGELE, Yontem.GUCLU_ZAYIF):
        sonuc = eslestir(HARITA, yontem, tohum=1)
        assert len(sonuc.eslesmeler) == 2
        assert sonuc.eslesmeyenler == []


def test_api_eslestir():
    yanit = TestClient(app).post("/api/eslestir", json={"harita": HARITA})
    assert yanit.status_code == 200
    assert yanit.json()["eslesmeler"][0]["ogrenci_a"] == "A"
