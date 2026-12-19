"""Hazırlık köşesi: içerik, durum, prova arkadaşı, sohbet kalıpları, anlatma provası."""

import copy
import importlib.util
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

KOK = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "backend"))
import ai  # noqa: E402
import state  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)

_spec = importlib.util.spec_from_file_location(
    "icerik_kontrol", KOK / "scripts" / "icerik_kontrol.py"
)
icerik_kontrol = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(icerik_kontrol)


@pytest.fixture(autouse=True)
def temiz():
    c.post("/api/reset")


# ---------- A1: içerik ve durum ----------


def test_reset_sonrasi_hazirlik_demo_degerleri():
    h = state.HAZIRLIK["P7"]
    assert {k: h[k] for k in ("tur_tamam", "isinma", "kalip", "anlatma")} == {
        "tur_tamam": True,
        "isinma": 2,
        "kalip": 1,
        "anlatma": 1,
    }
    assert h["son"] < state.simdi()
    assert set(state.HAZIRLIK) == {"P7"}  # diğer öğrencilerde kayıt yok
    state.HAZIRLIK["P7"]["isinma"] = 9
    state.PROVA_OTURUMLARI["h1"] = {}
    state.KALIP_TURLARI["k1"] = {}
    c.post("/api/reset")
    assert state.HAZIRLIK["P7"]["isinma"] == 2
    assert not state.PROVA_OTURUMLARI and not state.KALIP_TURLARI


def test_hazirlik_icerigi_denetimden_gecer():
    assert icerik_kontrol.denetle_hazirlik() == []
    assert len(state.HAZIRLIK_TURU) == 7 and len(state.SOHBET_KALIPLARI) == 8
    assert icerik_kontrol.YASAK == ai.YASAK_IFADELER


def test_eleyenler_dogru_secenegi_elemez_ve_her_yanlisi_kapsar():
    for g in state.ISINMA_OYUNLARI:
        yanlislar = {str(i) for i in range(len(g["secenekler"])) if i != g["dogru"]}
        assert set(g["eleyenler"]) == yanlislar, g["id"]
        ipuclari = {i["id"] for i in g["ipuclari_a"] + g["ipuclari_b"]}
        assert set(g["eleyenler"].values()) <= ipuclari, g["id"]


def test_icerik_denetimi_hatali_icerigi_yakalar(monkeypatch):
    gercek = icerik_kontrol._oku

    def bozuk(ad):
        veri = copy.deepcopy(gercek(ad))
        if ad == "isinma_oyunlari.json":
            veri[0]["eleyenler"] = {"0": "z9"}
        elif ad == "sohbet_kaliplari.json":
            for s in veri[0]["secenekler"]:
                s["ise_yarar"] = False
            veri[1]["secenekler"][0]["aciklama"] = "Bu kötü bir cevap."
        elif ad == "hazirlik_turu.json":
            veri[0]["hedef"] = "uc"
        return veri

    monkeypatch.setattr(icerik_kontrol, "_oku", bozuk)
    hatalar = "\n".join(icerik_kontrol.denetle_hazirlik())
    assert "eleyenler her yanlış" in hatalar and "'z9' ipucu yok" in hatalar
    assert "en az bir seçenek işe yarar" in hatalar and "yargılayıcı" in hatalar
    assert "hedef şunlardan biri" in hatalar


def test_birlikte_oyna_gorunumunde_eleyenler_gizli():
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    assert "eleyenler" not in o["oyun"] and "dogru" not in o["oyun"]
