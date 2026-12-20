"""Soru havuzu, oyun sırası, ek ipucu ve sıra dışı hazır cümle."""

from fastapi.testclient import TestClient

from app.cekirdek import durum
from main import app

c = TestClient(app)


def _oturum():
    return c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()


def test_ayni_ikili_her_isinmada_yeni_oyun():
    c.post("/api/reset")
    ilk = _oturum()
    c.post(
        f"/api/sessions/{ilk['id']}", json={"ogrenci": "P1", "tur": "anlama_kontrolu", "deger": 1}
    )
    c.put("/api/warmup/P7/stage", json={"asama": 1})
    ikinci = _oturum()
    assert ilk["oyun"]["id"] == "tren-1" and ikinci["oyun"]["id"] == "tren-2"


def test_ek_ipucu_yanlis_secimden_sonra_acilir():
    c.post("/api/reset")
    o = _oturum()
    assert "ek_ipucu" not in o["oyun"]
    r = c.post(
        f"/api/sessions/{o['id']}", json={"ogrenci": "P1", "tur": "anlama_kontrolu", "deger": 0}
    ).json()
    assert r["ipucu_acildi"] and r["oyun"]["ek_ipucu"]


def test_hazir_cumle_sira_beklerken_gonderilir_ve_sirayi_degistirmez():
    c.post("/api/reset")
    o = _oturum()
    assert o["sira"] == "P7"
    r = c.post(
        f"/api/sessions/{o['id']}",
        json={"ogrenci": "P1", "tur": "hazir_cumle", "deger": "Senin ipucun ne?"},
    ).json()
    assert r["sira"] == "P7" and r["paylasilan"][-1] == {
        "ogrenci": "P1",
        "metin": "Senin ipucun ne?",
    }
    assert (
        c.post(f"/api/sessions/{o['id']}", json={"ogrenci": "P1", "tur": "sira_gec"}).status_code
        == 409
    )


def test_teshis_yalnizca_cevaplanan_sorulari_sayar():
    dogru = {q["id"]: q["dogru"] for q in durum.KONU["sorular"]}
    m1 = [q["id"] for q in durum.KONU["sorular"] if q["adim"] == "M1"][:2]
    r = c.post("/api/diagnose", json={"ad": "Kısa", "cevaplar": {i: dogru[i] for i in m1}}).json()
    assert r["skorlar"]["M1"] == 1.0 and r["skorlar"]["M2"] == 0.0


def test_her_adimda_en_az_4_teshis_sorusu_ve_kart_havuzu():
    for adim in ("M1", "M2", "M3", "M4"):
        assert sum(q["adim"] == adim for q in durum.KONU["sorular"]) >= 4
        assert len(durum.YEDEK_KARTLAR[adim]["havuz"]["anlama_kontrolu"]) >= 3
