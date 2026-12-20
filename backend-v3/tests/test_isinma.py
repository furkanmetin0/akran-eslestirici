"""Isınma ve alıştırma modülü."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.cekirdek import durum  # noqa: E402
from app.yapay_zeka import prova  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)


@pytest.fixture(autouse=True)
def temiz():
    c.post("/api/reset")


def test_yol_haritasi_deniz():
    r = c.get("/api/warmup/P7/roadmap").json()
    assert r["harita_adi"] == "Tren hattı" and r["mevcut_asama"] == 1 and r["sade_mod"]
    assert [a["durum"] for a in r["asamalar"]] == ["tamamlandi", "simdiki", "kilitli", "kilitli"]
    assert [d["acik"] for d in r["duraklar"]] == [True, True, False]  # 2 oturum + sıradaki


def test_kademeli_olmayan_ogrenci_asama_3():
    r = c.get("/api/warmup/P2/roadmap").json()
    assert r["mevcut_asama"] == 3 and r["asamalar"][3]["durum"] == "simdiki"


def test_bugun_ne_olacak_isinma():
    r = c.get("/api/warmup/P7/today").json()
    assert r["oturum_tipi"] == "isinma" and r["es"] == {"id": "P1", "ad": "Ada"}
    assert [k["baslik"] for k in r["kareler"]] == [
        "Kiminle?",
        "Ne yapacağız?",
        "Kaç dakika?",
        "Nasıl biter?",
    ]
    assert r["sure_dk"] == 3 and any("Mola" in x for x in r["her_zaman"])


def test_bugun_ne_olacak_uzman_ve_prova():
    durum.SINIF["P7"]["kademeli_program"]["asama"] = 2
    r = c.get("/api/warmup/P7/today").json()
    assert r["oturum_tipi"] == "uzman_istasyonu" and "anlatıcısın" in r["kareler"][1]["metin"]
    durum.SINIF["P7"]["kademeli_program"]["asama"] = 0
    assert c.get("/api/warmup/P7/today").json()["oturum_tipi"] == "prova"


def test_checkin_kaydetmez_ve_kimlik_almaz():
    r = c.post("/api/warmup/checkin", json={"duygu": "yorgun"}).json()
    assert r["kaydedildi"] is False and r["oneriler"]["mola_hatirlat"]
    assert c.post("/api/warmup/checkin", json={"duygu": "uzgun"}).status_code == 422
    assert "ogrenci_id" not in c.app.openapi()["components"]["schemas"]["CheckinIn"]["properties"]


def test_prova_kural_geri_bildirimi():
    r = c.post(
        "/api/warmup/rehearsal",
        json={
            "ogrenci_id": "P7",
            "adim": "M3",
            "metin": "Payları aynıysa paydası küçük olan büyüktür",
        },
    ).json()
    gb = r["geri_bildirim"]
    assert r["kaynak"] == "kural" and "büyük" in gb["olumlu"] and gb["arkadasin_sorabilir"]
    kisa = c.post(
        "/api/warmup/rehearsal", json={"ogrenci_id": "P7", "adim": "M3", "metin": "bilmem"}
    )
    assert "örnek" in kisa.json()["geri_bildirim"]["oneri"]


def test_prova_llm_baglaninca_llm_kullanir(monkeypatch):
    cevap = {"olumlu": "Net yazdın.", "oneri": "Bir örnek ekle.", "arkadasin_sorabilir": "Neden?"}
    monkeypatch.setattr(prova, "llm_prova", lambda g: cevap)
    r = c.post("/api/warmup/rehearsal", json={"ogrenci_id": "P7", "adim": "M3", "metin": "x"})
    assert r.json()["kaynak"] == "llm" and r.json()["geri_bildirim"] == cevap


def test_oyunlar_cevap_gizli():
    r = c.get("/api/warmup/games", params={"tema": "trenler"}).json()
    assert len(r) == 3 and all(
        "dogru" not in g and "ipuclari_a" not in g and "ek_ipucu" not in g for g in r
    )


def test_asama_yalnizca_geri():
    assert c.put("/api/warmup/P7/stage", json={"asama": 2}).status_code == 409
    assert c.put("/api/warmup/P7/stage", json={"asama": 0}).json()["asama"] == 0
    assert c.put("/api/warmup/P2/stage", json={"asama": 0}).status_code == 409


def test_akran_rehberi_ve_asamalar():
    assert len(c.get("/api/warmup/stages").json()) == 4
    assert c.get("/api/warmup/peer-guide").json()["kimler_icin"] == "Sınıftaki herkes"
