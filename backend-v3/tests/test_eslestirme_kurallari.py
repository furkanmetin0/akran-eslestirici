"""Eşleştirme modülünün öğretmen ayarları ve açık kuralları."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import app  # noqa: E402

c = TestClient(app)


@pytest.fixture(autouse=True)
def temiz():
    c.post("/api/reset")


def test_kurallar_acik():
    r = c.get("/api/match/rules").json()
    assert r["acik_esigi"] == 0.5 and r["guclu_esigi"] == 0.75 and len(r["kurallar"]) == 5


def test_tanidik_akran_degisince_eslesme_degisir():
    r = c.put("/api/students/P7/familiar-peers", json={"tanidik_akranlar": ["P3"]}).json()
    assert r["tanidik_akranlar"] == ["P3"] and r["asama"] == 1
    ciftler = c.post("/api/match", json={"ogrenci_id": "P7"}).json()["ciftler"]
    assert {ciftler[0]["ogrenci_a"], ciftler[0]["ogrenci_b"]} == {"P7", "P3"}


def test_tanidik_akran_dogrulama():
    assert (
        c.put("/api/students/P7/familiar-peers", json={"tanidik_akranlar": ["P7"]}).status_code
        == 400
    )
    assert (
        c.put("/api/students/P7/familiar-peers", json={"tanidik_akranlar": ["YOK"]}).status_code
        == 404
    )
    fazla = {"tanidik_akranlar": ["P1", "P2", "P3", "P4"]}
    assert c.put("/api/students/P7/familiar-peers", json=fazla).status_code == 422


def test_kademeli_program_acilinca_asama_0():
    r = c.put("/api/students/P4/familiar-peers", json={"tanidik_akranlar": ["P1", "P5"]}).json()
    assert r == {"aktif": True, "asama": 0, "tanidik_akranlar": ["P1", "P5"]}


def test_eski_uclar_calisiyor():
    assert c.get("/api/health").json() == {"ok": True}
    assert len(c.post("/api/match").json()["ciftler"]) == 3
