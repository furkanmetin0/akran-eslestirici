"""Çalıştır (backend klasöründe):  python -m pytest -q"""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.cekirdek import durum as state  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)


@pytest.fixture(autouse=True)
def temiz():
    c.post("/api/reset")


def test_class_ve_tani_alani_yok():
    r = c.get("/api/class").json()
    assert len(r["ogrenciler"]) == 7
    yasak = {"tani", "teshis_kodu", "duygu", "kisilik", "otizm"}
    for o in r["ogrenciler"]:
        assert not yasak & set(o), o["id"]
    deniz = next(o for o in r["ogrenciler"] if o["id"] == "P7")
    assert deniz["aciklar"] == ["M2"] and "M3" in deniz["gucluler"]


def test_topic_cevaplari_gizler():
    r = c.get("/api/topic").json()
    assert len(r["sorular"]) == 16 and all("dogru" not in q for q in r["sorular"])


def test_tercih_kaydet_ve_dogrula():
    yeni = {
        "sade_mod": True,
        "yapilandirilmis_sohbet": True,
        "iletisim": "emoji",
        "ilgi_alani": "uzay",
    }
    assert c.put("/api/students/P7/preferences", json=yeni).json() == yeni
    assert c.get("/api/students/P7").json()["tercih_profili"]["ilgi_alani"] == "uzay"
    assert (
        c.put("/api/students/P7/preferences", json={**yeni, "ilgi_alani": "minecraft"}).status_code
        == 422
    )
    assert c.put("/api/students/YOK/preferences", json=yeni).status_code == 404


def test_diagnose_dogru_orani():
    dogru = {q["id"]: q["dogru"] for q in state.KONU["sorular"]}
    r = c.post("/api/diagnose", json={"ad": "Test", "cevaplar": dogru}).json()
    assert all(v == 1.0 for v in r["skorlar"].values())
    yarim = {"q1": dogru["q1"], "q2": 99}  # M1: 1/2 doğru, diğerleri boş
    r = c.post("/api/diagnose", json={"ogrenci_id": "P7", "cevaplar": yarim}).json()
    assert r["skorlar"]["M1"] == 0.5 and r["skorlar"]["M3"] == 0.0
    assert c.post("/api/diagnose", json={"cevaplar": {"q99": 0}, "ad": "X"}).status_code == 400


def test_deniz_yalnizca_tanidik_akranla_ve_anlatici():
    r = c.post("/api/match", json={"ogrenci_id": "P7"}).json()["ciftler"]
    assert r, "Deniz için çift bulunamadı"
    assert all({m["ogrenci_a"], m["ogrenci_b"]} <= {"P7", "P1", "P3"} for m in r)
    ilk = r[0]
    assert {ilk["ogrenci_a"], ilk["ogrenci_b"]} == {"P7", "P1"}
    assert ilk["karsilikli"] and ilk["oturum_tipi"] == "isinma"
    assert ilk["odak"] == {"adim": "M3", "anlatan": "P7", "ogrenen": "P1"}


def test_sinif_eslestirme_herkes_bir_kez():
    r = c.post("/api/match", json={}).json()
    ids = []
    for m in r["ciftler"]:
        ids += [m["ogrenci_a"], m["ogrenci_b"]] + ([m["kontrol_eden"]] if m["kontrol_eden"] else [])
    assert len(ids) == len(set(ids)) == 7 and r["eslesmeyen"] == []
    deniz = next(m for m in r["ciftler"] if "P7" in (m["ogrenci_a"], m["ogrenci_b"]))
    assert deniz["kontrol_eden"] is None  # Deniz'in ikilisine yabancı eklenmez


def test_asama_2de_uzman_istasyonu():
    state.SINIF["P7"]["kademeli_program"]["asama"] = 2
    m = c.post("/api/match", json={"ogrenci_id": "P7"}).json()["ciftler"][0]
    assert m["oturum_tipi"] == "uzman_istasyonu"
