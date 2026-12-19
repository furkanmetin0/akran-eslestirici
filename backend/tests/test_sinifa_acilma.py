"""Sınıfa açılma (Aşama 2 → 3): anlatma provası koşulu, ilk yeni arkadaş, öğrencinin geri dönüşü."""

import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import state  # noqa: E402
from birlikte_oyna import eslesme  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)


@pytest.fixture(autouse=True)
def temiz():
    c.post("/api/reset")


def _hamle(oid, ogrenci, tur, deger=None):
    return c.post(f"/api/sessions/{oid}", json={"ogrenci": ogrenci, "tur": tur, "deger": deger})


def _bekleyen_gecis():
    return next(
        (
            x
            for x in c.get("/api/play/decisions").json()["bekleyen"]
            if x["tur"] == "asama_gecisi" and x["ogrenci"] == "P7"
        ),
        None,
    )


def _asama2():
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
    _hamle(oid, "P7", "anlama_kontrolu", state.OTURUMLAR[oid]["oyun"]["dogru"])
    c.put("/api/play/ready/P7", json={"hazirim": True})
    c.post(f"/api/play/decisions/{_bekleyen_gecis()['id']}", json={"karar": "uygula"})


def _uzman_istasyonu():
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
    _hamle(oid, "P7", "aciklama", "Payları aynıysa paydası küçük olan kesir daha büyüktür.")
    _hamle(oid, "P1", "ortak_gorev", state.OTURUMLAR[oid]["kart"]["ortak_gorev"]["dogru"])
    _hamle(oid, "P1", "anlama_kontrolu", state.OTURUMLAR[oid]["kart"]["anlama_kontrolu"]["dogru"])


def _asama3_onerisi():
    _asama2()
    _uzman_istasyonu()
    c.put("/api/play/ready/P7", json={"hazirim": True})
    return _bekleyen_gecis()


# ---------- Geçiş kuralı ----------


def test_anlatma_provasi_olmadan_asama3_onerisi_gelmez():
    state.HAZIRLIK["P7"]["anlatma"] = 0
    assert _asama3_onerisi() is None
    k = c.get("/api/teacher/students/P7").json()
    kosul = {x["ad"]: x for x in k["kademeli"]["gecis_kosullari"]}
    assert kosul["En az 1 anlatma provası"]["tamam"] is False
    assert kosul["Uzman istasyonu (en az 1)"]["tamam"] is True


def test_anlatma_provasi_yapilinca_oneri_gelir_ve_dayanakta_gorunur():
    state.HAZIRLIK["P7"]["anlatma"] = 0
    assert _asama3_onerisi() is None
    r = c.post(
        "/api/prep/P7/explain",
        json={"adim": "M3", "metin": "Paydası küçük olan kesirde parçalar daha büyüktür."},
    )
    assert r.status_code == 200
    oneri = _bekleyen_gecis()
    assert oneri and "Aşama 3" in oneri["metin"]
    assert "1 anlatma provası" in oneri["dayanak"]


def test_asama1_kosullari_anlatma_provasina_bakmaz():
    state.HAZIRLIK["P7"]["anlatma"] = 0
    k = c.get("/api/teacher/students/P7").json()
    adlar = [x["ad"] for x in k["kademeli"]["gecis_kosullari"]]
    assert not any("anlatma" in a for a in adlar)


# ---------- İlk yeni arkadaş adayları ----------


def test_asama3_onerisinde_yeni_arkadas_adaylari_kurala_uyar():
    oneri = _asama3_onerisi()
    adaylar = oneri["yeni_arkadas_adaylari"]
    ids = [a["id"] for a in adaylar]
    assert ids, "Deniz için en az bir aday olmalı"
    assert "P7" not in ids and "P1" not in ids and "P3" not in ids  # kendisi ve tanıdıklar yok
    assert len(ids) <= 3
    # Elif (P5) ile iki yönlü: Elif M2'de güçlü, Deniz'den M1'i öğrenebilir.
    assert ids[0] == "P5" and adaylar[0]["iki_yonlu"] is True
    assert adaylar[0]["neden"].startswith("M2'de güçlü") and "Deniz'den" in adaylar[0]["neden"]
    for a in adaylar:
        assert a["skor"] > 0


def test_onceki_asamalarin_onerisinde_aday_listesi_yok():
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
    _hamle(oid, "P7", "anlama_kontrolu", state.OTURUMLAR[oid]["oyun"]["dogru"])
    c.put("/api/play/ready/P7", json={"hazirim": True})
    assert "yeni_arkadas_adaylari" not in _bekleyen_gecis()


def test_onayda_secilen_ilk_yeni_arkadas_kaydedilir_ve_eslesmede_one_cikar():
    oneri = _asama3_onerisi()
    r = c.post(f"/api/play/decisions/{oneri['id']}", json={"karar": "uygula", "yeni_arkadas": "P6"})
    assert r.status_code == 200
    assert r.json()["kayit"]["etki"]["yeni_arkadas_ad"] == "Furkan"
    kp = state.SINIF["P7"]["kademeli_program"]
    assert kp["asama"] == 3 and kp["ilk_yeni_arkadas"] == "P6"
    ilk = eslesme.ciftler("P7")[0]
    assert {ilk["ogrenci_a"], ilk["ogrenci_b"]} == {"P7", "P6"}
    assert "ilk yeni arkadaş" in ilk["neden"]
    plan = c.get("/api/play/plan/P7").json()
    assert plan["es"] == "P6"
    assert plan["yeni_arkadas"]["metin"] == "Furkan sınıfından, yeni bir arkadaş."


def test_aday_olmayan_arkadas_reddedilir_ve_hicbir_sey_degismez():
    oneri = _asama3_onerisi()
    for kotu in ("P1", "P9", "P7"):
        r = c.post(
            f"/api/play/decisions/{oneri['id']}", json={"karar": "uygula", "yeni_arkadas": kotu}
        )
        assert r.status_code == 409
    r = c.post(
        f"/api/teacher/suggestions/{oneri['id']}", json={"karar": "uygula", "yeni_arkadas": "P1"}
    )
    assert r.status_code == 409
    assert state.SINIF["P7"]["kademeli_program"]["asama"] == 2
    assert _bekleyen_gecis() is not None


def test_yok_sayarken_arkadas_secilemez():
    oneri = _asama3_onerisi()
    r = c.post(
        f"/api/play/decisions/{oneri['id']}", json={"karar": "yok_say", "yeni_arkadas": "P5"}
    )
    assert r.status_code == 409


def test_arkadas_secmeden_onay_olagan_eslesmeye_katar():
    oneri = _asama3_onerisi()
    c.post(f"/api/teacher/suggestions/{oneri['id']}", json={"karar": "uygula"})
    kp = state.SINIF["P7"]["kademeli_program"]
    assert kp["asama"] == 3 and not kp.get("ilk_yeni_arkadas")
    assert c.get("/api/play/plan/P7").json()["yeni_arkadas"] is None


def test_geri_alinca_ilk_yeni_arkadas_da_geri_alinir():
    oneri = _asama3_onerisi()
    c.post(f"/api/play/decisions/{oneri['id']}", json={"karar": "uygula", "yeni_arkadas": "P5"})
    c.post("/api/play/decisions/undo")
    kp = state.SINIF["P7"]["kademeli_program"]
    assert kp["asama"] == 2 and kp.get("ilk_yeni_arkadas") is None
    ilk = eslesme.ciftler("P7")[0]
    assert "P5" not in (ilk["ogrenci_a"], ilk["ogrenci_b"])  # tanıdık kuralı yeniden geçerli


# ---------- Öğrencinin panelindeki kart ----------


def test_sinifa_acilma_karti_sayilari_ve_durumu():
    d = c.get("/api/play/class-opening/P7").json()
    assert d["durum"] == "yolda" and d["asama"] == 1
    adimlar = {a["ad"]: a for a in d["adimlar"]}
    assert set(adimlar) == {"Anlatma provası", "Tanıdık arkadaşla ısınma", "Ders köprüsü oturumu"}
    assert adimlar["Anlatma provası"]["deger"] == 1 and adimlar["Anlatma provası"]["tamam"]
    assert adimlar["Tanıdık arkadaşla ısınma"]["hedef"] == 3
    assert d["siradaki"].startswith("Sıradaki:")
    assert "Tanı" in d["aciklama"] and "öğretmenindir" in d["aciklama"]

    oneri = _asama3_onerisi()
    assert c.get("/api/play/class-opening/P7").json()["durum"] == "onay_bekliyor"
    c.post(f"/api/play/decisions/{oneri['id']}", json={"karar": "uygula", "yeni_arkadas": "P5"})
    d = c.get("/api/play/class-opening/P7").json()
    assert d["durum"] == "acildi" and d["ilk_yeni_arkadas"] == {"id": "P5", "ad": "Elif"}


def test_programda_olmayan_ogrencinin_karti_bos():
    d = c.get("/api/play/class-opening/P1").json()
    assert d == {"ogrenci": "P1", "durum": "programda_degil", "asama": None, "adimlar": []}


def test_kart_duygu_ya_da_tani_verisi_icermez():
    metin = json.dumps(c.get("/api/play/class-opening/P7").json(), ensure_ascii=False).lower()
    for yasak in ("otizm", "duygu", "mola", "puan", "endişeli"):
        assert yasak not in metin


# ---------- Öğrencinin geri dönüşü ----------


def test_ogrenci_tanidik_arkadasina_donebilir_ve_kayda_gecer():
    oneri = _asama3_onerisi()
    c.post(f"/api/play/decisions/{oneri['id']}", json={"karar": "uygula", "yeni_arkadas": "P5"})
    r = c.post("/api/play/stage/P7/back")
    assert r.status_code == 200 and r.json()["asama"] == 2
    son = state.ASAMA_GECMISI[-1]
    assert son["eski"] == 3 and son["yeni"] == 2 and son["kaynak"] == "ogrenci"
    ilk = eslesme.ciftler("P7")[0]
    assert {ilk["ogrenci_a"], ilk["ogrenci_b"]} <= {"P7", "P1", "P3"}


def test_geri_donus_asama0da_ve_program_disinda_reddedilir():
    assert c.post("/api/play/stage/P1/back").status_code == 409
    c.post("/api/play/stage/P7/back")  # 1 -> 0
    assert state.SINIF["P7"]["kademeli_program"]["asama"] == 0
    assert c.post("/api/play/stage/P7/back").status_code == 409
    assert c.post("/api/play/stage/P99/back").status_code == 404
