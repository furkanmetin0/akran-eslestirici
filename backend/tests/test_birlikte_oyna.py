"""Birlikte Oyna paketinin beş adımı: tercihler, ısınma, öğretmen kararı, uzman istasyonu, köprü."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import state  # noqa: E402
from birlikte_oyna import isinma, sinif_koprusu  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)
TEMALAR = ("trenler", "uzay", "hayvanlar", "blok_dunyasi")


@pytest.fixture(autouse=True)
def temiz():
    c.post("/api/reset")


def _hamle(oid, ogrenci, tur, deger=None):
    return c.post(f"/api/sessions/{oid}", json={"ogrenci": ogrenci, "tur": tur, "deger": deger})


def _isinmayi_bitir():
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
    dogru = state.OTURUMLAR[oid]["oyun"]["dogru"]
    assert _hamle(oid, "P7", "anlama_kontrolu", dogru).json()["bitti"]
    c.put("/api/play/ready/P7", json={"hazirim": True})  # Deniz "Hazırım" der
    return oid


def _asama_onayla():
    oneri = next(
        x for x in c.get("/api/play/decisions").json()["bekleyen"] if x["tur"] == "asama_gecisi"
    )
    return c.post(
        f"/api/play/decisions/{oneri['id']}",
        json={"karar": "uygula", "gerekce": "3 oturum iyi geçti"},
    )


def _uzmani_bitir():
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    assert o["tip"] == "uzman_istasyonu"
    oid = o["id"]
    assert (
        _hamle(
            oid, "P7", "aciklama", "Payları aynıysa paydası küçük olan kesir büyüktür."
        ).status_code
        == 200
    )
    gorev = state.OTURUMLAR[oid]["kart"]["ortak_gorev"]["dogru"]
    _hamle(oid, "P1", "ortak_gorev", gorev)
    soru = state.OTURUMLAR[oid]["kart"]["anlama_kontrolu"]["dogru"]
    return _hamle(oid, "P1", "anlama_kontrolu", soru).json()


# ---------- 1. Tercihler ----------


def test_tercih_etkileri_ve_gecmisi():
    p = c.get("/api/play/preferences/P7").json()
    assert p["asama"] == 1 and any("sade" in e.lower() for e in p["etkiler"])
    yeni = {**p["tercih_profili"], "ilgi_alani": "uzay"}
    p = c.put("/api/play/preferences/P7", json=yeni).json()
    assert p["tercih_profili"]["ilgi_alani"] == "uzay"
    assert p["gecmis"][-1] == p["gecmis"][-1] | {
        "alan": "ilgi_alani",
        "eski": "Trenler",
        "yeni": "Uzay",
    }
    assert any("uzay" in e for e in p["etkiler"])


def test_bugun_plani():
    plan = c.get("/api/play/plan/P7").json()
    assert plan["var"] and plan["es"] == "P1" and plan["oturum_tipi"] == "isinma"
    assert plan["sure_dakika"] == 3 and len(plan["adimlar"]) == 4 and "Mola" in plan["guvence"]


# ---------- 2. Isınma ----------


def test_her_temada_en_az_iki_oyun_var_ve_bicim_dogru():
    for tema in TEMALAR:
        oyunlar = [g for g in state.ISINMA_OYUNLARI if g["tema"] == tema]
        assert len(oyunlar) >= 2, tema
        for g in oyunlar:
            assert 0 <= g["dogru"] < len(g["secenekler"])
            ids = [i["id"] for i in g["ipuclari_a"] + g["ipuclari_b"]]
            assert len(ids) == len(set(ids)) and g["ipuclari_a"] and g["ipuclari_b"]


def test_ayni_ikili_ayni_oyunu_tekrar_oynamaz():
    ilk = isinma.oyun_sec("hayvanlar", "P7", "P3")["id"]
    ikinci = isinma.oyun_sec("hayvanlar", "P3", "P7")["id"]
    assert ilk != ikinci and ilk.startswith("hayvan") and ikinci.startswith("hayvan")


def test_oyun_ogrencinin_temasindan_gelir():
    c.put(
        "/api/students/P7/preferences",
        json={**state.SINIF["P7"]["tercih_profili"], "ilgi_alani": "blok_dunyasi"},
    )
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    assert o["oyun"]["tema"] == "blok_dunyasi"


def test_ayni_ipucu_iki_kez_paylasilamaz_ve_ozet_cikar():
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
    dn = c.get(f"/api/sessions/{oid}", params={"ogrenci": "P7"}).json()["benim_ipuclarim"]
    ad = c.get(f"/api/sessions/{oid}", params={"ogrenci": "P1"}).json()["benim_ipuclarim"]
    _hamle(oid, "P7", "ipucu_paylas", dn[0]["id"])
    _hamle(oid, "P1", "ipucu_paylas", ad[0]["id"])
    assert _hamle(oid, "P7", "ipucu_paylas", dn[0]["id"]).status_code == 409
    yanlis = (state.OTURUMLAR[oid]["oyun"]["dogru"] + 1) % 4
    _hamle(oid, "P7", "anlama_kontrolu", yanlis)
    r = _hamle(oid, "P1", "anlama_kontrolu", state.OTURUMLAR[oid]["oyun"]["dogru"]).json()
    assert r["bitti"] and r["ozet"]["deneme"] == 2 and r["ozet"]["iki_taraf_paylasti"]


# ---------- 3. Öğretmen kararı ----------


def test_karar_kaydi_ve_geri_alma():
    _isinmayi_bitir()
    ozet = c.get("/api/play/decisions", params={"ogrenci": "P7"}).json()
    assert ozet["durum"] == "bekliyor" and ozet["bekleyen"]
    kayit = _asama_onayla().json()["kayit"]
    assert kayit["etki"] == {
        "ogrenci": "P7",
        "eski_asama": 1,
        "yeni_asama": 2,
        "eski_baslangic": 0,
    }
    assert kayit["gerekce"] == "3 oturum iyi geçti"
    assert c.get("/api/play/decisions", params={"ogrenci": "P7"}).json()["durum"] == "onaylandi"

    geri = c.post("/api/play/decisions/undo").json()
    assert geri["geri_alindi"] and state.SINIF["P7"]["kademeli_program"]["asama"] == 1
    assert c.get("/api/play/decisions", params={"ogrenci": "P7"}).json()["durum"] == "bekliyor"
    assert c.post("/api/play/decisions/undo").status_code == 409  # geri alınacak karar kalmadı


# ---------- 4. Uzman istasyonu ----------


def test_ortak_gorevler_tum_adim_ve_temalarda_var():
    for adim in state.ADIM_ADLARI:
        for tema in TEMALAR:
            g = state.ORTAK_GOREVLER[adim][tema]
            assert 0 <= g["dogru"] < len(g["secenekler"]), (adim, tema)


def test_hazir_kartta_ortak_gorev_temaya_uyar():
    _isinmayi_bitir()
    _asama_onayla()
    c.put(
        "/api/students/P7/preferences",
        json={**state.SINIF["P7"]["tercih_profili"], "ilgi_alani": "uzay"},
    )
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    adim = o["odak"]["adim"]
    assert o["kart"]["ortak_gorev"]["soru"] == state.ORTAK_GOREVLER[adim]["uzay"]["soru"]


def test_kisa_aciklama_reddedilir():
    _isinmayi_bitir()
    _asama_onayla()
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
    r = _hamle(oid, "P7", "aciklama", "Böyle.")
    assert r.status_code == 409 and "cümle" in r.json()["detail"]


def test_uzman_istasyonu_ozeti_ve_tas_kaydi():
    _isinmayi_bitir()
    _asama_onayla()
    r = _uzmani_bitir()
    assert r["bitti"] and r["kopru_tasi"] and r["ozet"]["ilk_denemede"] and r["ozet"]["tas_no"] == 8
    tas = state.KOPRU["taslar"][-1]
    assert (tas["anlatan"], tas["ogrenen"], tas["adim"]) == ("P7", "P1", "M3")


# ---------- 5. Sınıf köprüsü ----------


def test_kopru_durumu_ve_mesajlari():
    k = c.get("/api/play/bridge").json()
    assert k["tas"] == 7 and k["kalan"] == 1 and k["mesaj"] == "Son bir taş kaldı."
    assert k["taslar"][0]["anlatan_ad"] and k["taslar"][0]["adim_adi"]
    sinif_koprusu.tas_ekle("P7", "P1", "M3")
    k = c.get("/api/play/bridge").json()
    assert (
        k["tamamlandi"] and "tamamlandı" in k["mesaj"] and k["taslar"][0]["anlatan_ad"] == "Deniz"
    )


# ---------- Akış ----------


def _aktif():
    return c.get("/api/play/flow/P7").json()["aktif"]


def test_akis_bes_adimi_sirayla_ilerler():
    assert _aktif() == "tercihler"
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
    assert _aktif() == "isinma"
    _hamle(oid, "P7", "anlama_kontrolu", state.OTURUMLAR[oid]["oyun"]["dogru"])
    assert _aktif() == "ogretmen_karari"
    c.put("/api/play/ready/P7", json={"hazirim": True})
    _asama_onayla()
    assert _aktif() == "uzman_istasyonu"
    _uzmani_bitir()
    akis = c.get("/api/play/flow/P7").json()
    assert all(a["durum"] == "tamam" for a in akis["adimlar"])


def test_kademeli_olmayan_ogrenci_isinmayi_atlar():
    akis = c.get("/api/play/flow/P2").json()
    durum = {a["id"]: a["durum"] for a in akis["adimlar"]}
    assert durum["isinma"] == "atlandi" and durum["ogretmen_karari"] == "atlandi"


def test_ilk_taslar_sinif_verisiyle_tutarli():
    """Önceden konan her taşta anlatan o adımda güçlü, öğrenen açıklı olmalı."""
    for t in state.KOPRU["taslar"]:
        assert state.SINIF[t["anlatan"]]["skorlar"][t["adim"]] >= 0.75, t
        assert state.SINIF[t["ogrenen"]]["skorlar"][t["adim"]] < 0.5, t


# ---------- Adım rehberi ve demo kısayolu ----------


def test_her_adimin_rehberi_var():
    for i, adim in enumerate(
        ["tercihler", "isinma", "ogretmen_karari", "uzman_istasyonu", "sinif_koprusu"]
    ):
        r = c.get(f"/api/play/steps/{adim}", params={"ogrenci": "P7"}).json()
        assert r["no"] == i + 1 and r["amac"] and len(r["kurallar"]) >= 3 and len(r["roller"]) == 3
        assert r["canli"] is not None
    assert c.get("/api/play/steps/yok").status_code == 404


def test_rehber_canli_veri():
    t = c.get("/api/play/steps/tercihler").json()["canli"]
    assert [o["ad"] for o in t["ogrenciler"]] == ["Deniz", "Ada"] and t["plan"]["var"]
    k = c.get("/api/play/steps/ogretmen_karari").json()["canli"]
    assert {x["ad"]: x["tamam"] for x in k["kosullar"]}["Tamamlanan oturum (en az 3)"] is False
    u = c.get("/api/play/steps/uzman_istasyonu").json()["canli"]
    assert u["odak"]["anlatan"] == "Deniz" and u["odak"]["adim"] == "M3"


@pytest.mark.parametrize(
    ("hedef", "aktif"),
    [
        ("tercihler", "tercihler"),
        ("isinma", "isinma"),
        ("ogretmen_karari", "ogretmen_karari"),
        ("uzman_istasyonu", "uzman_istasyonu"),
        ("sinif_koprusu", "sinif_koprusu"),
    ],
)
def test_demo_kisayolu_hedef_adima_gider(hedef, aktif):
    r = c.post(f"/api/play/demo/jump/{hedef}").json()
    akis = c.get("/api/play/flow/P7").json()
    assert akis["aktif"] == aktif
    if hedef == "sinif_koprusu":
        assert all(a["durum"] == "tamam" for a in akis["adimlar"])
        assert c.get("/api/play/bridge").json()["tamamlandi"]
    if hedef in ("isinma", "uzman_istasyonu"):
        assert not state.OTURUMLAR[r["oturum"]]["bitti"]
