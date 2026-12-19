"""Kademeli köprü: dönüşüm, Keşif, öğrenci kartı, sık mola, bugünlük bitir, rol daveti, teşekkür."""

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


def _isinma_bitir(es="P1"):
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": es}).json()["id"]
    _hamle(oid, "P7", "anlama_kontrolu", state.OTURUMLAR[oid]["oyun"]["dogru"])
    return oid


def _asama2():
    _isinma_bitir()
    c.put("/api/play/ready/P7", json={"hazirim": True})
    oneri = next(
        x for x in c.get("/api/play/decisions").json()["bekleyen"] if x["tur"] == "asama_gecisi"
    )
    c.post(f"/api/play/decisions/{oneri['id']}", json={"karar": "uygula"})


# ---------- Tanıdık akran grubunda dönüşüm ----------


def test_isinmada_sira_en_uzun_suredir_calisilmayan_tanidikta():
    # Geçmiş: Deniz 5 gün önce Ada ile, 3 gün önce Cemre ile oynadı -> bugün Ada.
    assert eslesme.en_iyi_es("P7") == "P1"
    assert "dönüşüm" in eslesme.ciftler("P7")[0]["neden"]
    _isinma_bitir("P1")
    # Ada ile yeni oynadı, öneri bekletilir (aşama 1'de kalır) -> sıra Cemre'de.
    assert eslesme.en_iyi_es("P7") == "P3"


def test_ders_koprusunde_tamamlayicilik_korunur_ama_son_ese_ceza_var():
    _asama2()
    c1 = eslesme.ciftler("P7")
    ada = next(x for x in c1 if "P1" in (x["ogrenci_a"], x["ogrenci_b"]))
    cemre = next(x for x in c1 if "P3" in (x["ogrenci_a"], x["ogrenci_b"]))
    assert ada["skor"] == 1.6 and cemre["skor"] == 1.55  # Ada 1,85 - 0,25 ceza; yine de önde
    assert c1[0] is ada and ada["odak"]["anlatan"] == "P7"


# ---------- Rol daveti ----------


def test_once_dinlemek_istiyorum_rolleri_cevirir():
    _asama2()
    plan = c.get("/api/play/plan/P7", params={"es": "P1"}).json()
    assert plan["rol_daveti"]["durum"] == "davet" and plan["akran_hazirlik"]["maddeler"]
    c.put("/api/play/role/P7", json={"dinlemek": True})
    plan = c.get("/api/play/plan/P7", params={"es": "P1"}).json()
    assert plan["rol_daveti"]["durum"] == "dinleyecek" and plan["odak"]["anlatan"] == "P1"
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    assert o["odak"] == {"adim": "M2", "anlatan": "P1", "ogrenen": "P7"}


# ---------- Aşama 0 Keşif ----------


def test_kesif_asamasi_eslesmez_ve_oneriyle_ilerler():
    r = c.post(
        "/api/teacher/students/P7/stage", json={"yon": "geri", "gerekce": "Önce ekranı tanısın"}
    )
    assert r.json()["kademeli"]["asama"] == 0
    assert eslesme.ciftler("P7") == []
    plan = c.get("/api/play/plan/P7").json()
    assert plan["var"] is False and plan["kesif"] is True
    h = c.get("/api/play/discovery/P7").json()
    assert len(h["kareler"]) == 4 and "Ada" in h["kareler"][1]["metin"] and not h["kesif_tamam"]
    c.post("/api/play/discovery/P7/complete")
    c.put("/api/play/ready/P7", json={"hazirim": True})
    oneri = next(
        x for x in c.get("/api/play/decisions").json()["bekleyen"] if x["tur"] == "asama_gecisi"
    )
    assert "Aşama 1" in oneri["metin"]
    c.post(f"/api/play/decisions/{oneri['id']}", json={"karar": "uygula"})
    assert state.SINIF["P7"]["kademeli_program"]["asama"] == 1


# ---------- Öğrenci kartı ve kademeli yönetim ----------


def test_ogrenci_karti():
    k = c.get("/api/teacher/students/P7").json()
    assert k["kademeli"]["asama_adi"] == "Isınma" and [
        t["ad"] for t in k["kademeli"]["tanidik"]
    ] == ["Ada", "Cemre"]
    assert [x["es_ad"] for x in k["ikili_gecmisi"]] == ["Cemre", "Ada"]  # en yeni başta
    assert k["kademeli"]["gecmis"][0]["yeni_ad"] == "Isınma"
    assert {s["adim"]: s["durum"] for s in k["skorlar"]}["M3"] == "guclu"
    assert k["katilim"]["mola"] == 1 and "P7" not in [x["id"] for x in k["sinif_arkadaslari"]]


def _tanidik(akranlar, onay=True):
    return c.put(
        "/api/teacher/students/P7/familiar", json={"akranlar": akranlar, "akran_onayi": onay}
    )


def test_tanidik_grubu_ve_program():
    r = _tanidik(["P1", "P3", "P5"])
    assert [t["id"] for t in r.json()["kademeli"]["tanidik"]] == ["P1", "P3", "P5"]
    assert r.json()["kademeli"]["akran_onayi"]["akranlar"] == ["P1", "P3", "P5"]
    assert _tanidik(["P7"]).status_code == 409
    assert _tanidik([]).status_code == 409
    assert _tanidik(["P9"]).status_code == 409
    assert _tanidik(["P1"], onay=False).status_code == 409  # akran da gönüllü

    # Aile ve öğrenci onayı olmadan programa alınmaz.
    assert c.put("/api/teacher/students/P4/program", json={"aktif": True}).status_code == 409
    assert (
        c.put(
            "/api/teacher/students/P4/program", json={"aktif": True, "aile_onayi": True}
        ).status_code
        == 409
    )
    r = c.put(
        "/api/teacher/students/P4/program",
        json={"aktif": True, "aile_onayi": True, "ogrenci_onayi": True},
    ).json()
    assert r["kademeli"]["aktif"] and r["kademeli"]["asama"] == 0
    assert r["kademeli"]["onay"]["aile"] and r["kademeli"]["onay"]["ogrenci"]
    r = c.put("/api/teacher/students/P4/program", json={"aktif": False}).json()
    assert not r["kademeli"]["aktif"] and r["kademeli"]["asama"] is None


def test_asama_geri_ve_ileri_kayda_gecer():
    c.post("/api/teacher/students/P7/stage", json={"yon": "ileri"})
    c.post(
        "/api/teacher/students/P7/stage",
        json={"yon": "geri", "gerekce": "Isınmaya biraz daha devam"},
    )
    g = c.get("/api/teacher/students/P7").json()["kademeli"]["gecmis"]
    assert (g[0]["eski"], g[0]["yeni"], g[0]["gerekce"]) == (2, 1, "Isınmaya biraz daha devam")
    assert c.post("/api/teacher/students/P2/stage", json={"yon": "geri"}).status_code == 409


# ---------- Bugünlük bitir ve sık mola ----------


def test_bugunluk_bitir():
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
    _hamle(oid, "P7", "mola")
    r = _hamle(oid, "P7", "ayril").json()
    assert r["bitti"] and r["ayrilan"] == "P7" and "teşekkürler" in r["es_karti"]
    assert state.SINIF["P7"]["katilim"]["erken_ayrilma"] == 1
    assert state.GECMIS[-1]["ayrilan"] == "P7" and state.GECMIS[-1]["molalar"] == {"P7": 1}
    assert not state.GECMIS[-1]["basarili"]
    assert c.get("/api/play/flow/P7").json()["aktif"] == "isinma"  # tamamlanmış sayılmaz


def test_sik_mola_onerisi_onceki_asamaya_dondurur():
    _asama2()
    for _ in range(2):
        oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
        _hamle(oid, "P7", "mola")
        _hamle(oid, "P7", "devam")
        _hamle(oid, "P7", "mola")
        _hamle(oid, "P7", "ayril")
    oneri = next(
        x for x in c.get("/api/teacher/overview").json()["oneriler"] if x["tur"] == "sik_mola"
    )
    assert oneri["ogrenci"] == "P7" and "önceki aşama" in oneri["metin"]
    c.post(f"/api/teacher/suggestions/{oneri['id']}", json={"karar": "uygula"})
    assert state.SINIF["P7"]["kademeli_program"]["asama"] == 1


# ---------- Teşekkür kartı ----------


def test_tesekkur_karti():
    _asama2()
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    oid = o["id"]
    assert (
        c.post(
            f"/api/play/sessions/{oid}/thanks", json={"ogrenci": "P1", "secenek": "net"}
        ).status_code
        == 409
    )
    _hamle(oid, "P7", "aciklama", "Payları aynıysa paydası küçük olan kesir daha büyüktür.")
    _hamle(oid, "P1", "ortak_gorev", state.OTURUMLAR[oid]["kart"]["ortak_gorev"]["dogru"])
    _hamle(oid, "P1", "anlama_kontrolu", state.OTURUMLAR[oid]["kart"]["anlama_kontrolu"]["dogru"])
    r = c.post(f"/api/play/sessions/{oid}/thanks", json={"ogrenci": "P1", "secenek": "net"}).json()
    assert r["tesekkurler"][0] == r["tesekkurler"][0] | {
        "alan": "P7",
        "metin": "Açıklaman çok netti.",
    }
    assert (
        c.post(
            f"/api/play/sessions/{oid}/thanks", json={"ogrenci": "P1", "secenek": "net"}
        ).status_code
        == 409
    )


# ---------- Geçiş koşulları aşama içinde sayılır ----------


def test_kosullar_asama_basindan_sayilir():
    k = c.get("/api/teacher/students/P7").json()
    assert k["katilim"]["bu_asamada"] == {"oturum": 2, "mola": 1, "erken_ayrilma": 0}
    _asama2()
    # Aşama 2'ye geçince sayaç sıfırlanır: ısınma oturumları Aşama 3 önerisini tetiklemez.
    k = c.get("/api/teacher/students/P7").json()
    assert k["katilim"]["bu_asamada"]["oturum"] == 0
    c.put("/api/play/ready/P7", json={"hazirim": True})
    bekleyen = c.get("/api/play/decisions").json()["bekleyen"]
    assert not [x for x in bekleyen if x["tur"] == "asama_gecisi" and x["ogrenci"] == "P7"]
    kosul = {x["ad"]: x["tamam"] for x in k["kademeli"]["gecis_kosullari"]}
    assert kosul["Uzman istasyonu (en az 1)"] is False


def test_asama2_bir_uzman_istasyonu_ve_hazirimla_asama3_onerisi():
    _asama2()
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    oid = o["id"]
    _hamle(oid, "P7", "aciklama", "Payları aynıysa paydası küçük olan kesir daha büyüktür.")
    _hamle(oid, "P1", "ortak_gorev", state.OTURUMLAR[oid]["kart"]["ortak_gorev"]["dogru"])
    _hamle(oid, "P1", "anlama_kontrolu", state.OTURUMLAR[oid]["kart"]["anlama_kontrolu"]["dogru"])
    c.put("/api/play/ready/P7", json={"hazirim": True})
    oneri = next(
        x for x in c.get("/api/play/decisions").json()["bekleyen"] if x["tur"] == "asama_gecisi"
    )
    assert "Aşama 3" in oneri["metin"] and "1 uzman istasyonu" in oneri["dayanak"]


def test_karar_geri_alininca_asama_sayaci_korunur():
    _isinma_bitir()
    c.put("/api/play/ready/P7", json={"hazirim": True})
    oneri = next(
        x for x in c.get("/api/play/decisions").json()["bekleyen"] if x["tur"] == "asama_gecisi"
    )
    c.post(f"/api/play/decisions/{oneri['id']}", json={"karar": "uygula"})
    c.post("/api/play/decisions/undo")
    k = c.get("/api/teacher/students/P7").json()
    assert k["kademeli"]["asama"] == 1 and k["katilim"]["bu_asamada"]["oturum"] == 3
