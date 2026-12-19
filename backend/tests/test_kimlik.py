"""Giriş ekranları: resimli şifre, öğretmen PIN'i ve token'a bağlı yetki kuralları."""

import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import state  # noqa: E402
from kimlik import oturumlar, resimli_sifre  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)
KOD = "KOPRU5"
DENIZ_SIFRE = ["gunes", "agac", "balik"]
ADA_SIFRE = ["elma", "kedi", "top"]


@pytest.fixture(autouse=True)
def temiz():
    c.post("/api/reset")


@pytest.fixture
def zorunlu(monkeypatch):
    """Giriş zorunlu mod: token'sız istek reddedilir."""
    monkeypatch.setenv("GIRIS_ZORUNLU", "1")


def _giris(ogrenci="P7", resimler=None, kapi="ogrenci"):
    return c.post(
        "/api/auth/login",
        json={
            "sinif_kodu": KOD,
            "ogrenci_id": ogrenci,
            "resimler": resimler or (DENIZ_SIFRE if ogrenci == "P7" else ADA_SIFRE),
            "kapi": kapi,
        },
    )


def _baslik(token):
    return {"Authorization": f"Bearer {token}"}


def _ogretmen():
    return c.post("/api/auth/teacher-login", json={"pin": "1234"}).json()["token"]


# ---------- Giriş ----------


def test_dogru_resimli_sifre_token_dondurur():
    r = _giris()
    assert r.status_code == 200
    j = r.json()
    assert j["token"] and j["ogrenci_id"] == "P7" and j["ad"] == "Deniz"
    assert j["kapi"] == "ogrenci" and j["sade_gorunum_varsayilan"] is False
    me = c.get("/api/auth/me", headers=_baslik(j["token"])).json()
    assert me["rol"] == "ogrenci" and me["ogrenci_id"] == "P7"


def test_yanlis_sira_sakin_mesajla_401():
    r = _giris(resimler=["agac", "gunes", "balik"])
    assert r.status_code == 401
    assert r.json()["detail"] == "Bu sıra olmadı. Baştan seçebilirsin."


def test_bes_hatadan_sonra_ogretmenine_sor_kilit_yok():
    for _ in range(resimli_sifre.OGRETMENE_SOR_ESIGI):
        r = _giris(resimler=["elma", "elma", "elma"])
    assert r.status_code == 401 and r.json()["detail"] == "Öğretmenine sorabilirsin."
    # Kilit yok: doğru sıra hâlâ girer ve sayaç sıfırlanır.
    assert _giris().status_code == 200
    assert "P7" not in resimli_sifre.HATALAR


def test_yanlis_sinif_kodu_404():
    assert c.get("/api/auth/classes/YANLIS/students").status_code == 404
    r = c.post(
        "/api/auth/login",
        json={"sinif_kodu": "YANLIS", "ogrenci_id": "P7", "resimler": DENIZ_SIFRE},
    )
    assert r.status_code == 404


def test_sinif_kodu_buyuk_kucuk_harf_duyarsiz():
    assert c.get("/api/auth/classes/kopru5/students").status_code == 200


def test_ogrenci_listesinde_kademeli_bilgisi_yok():
    r = c.get(f"/api/auth/classes/{KOD}/students")
    assert r.status_code == 200
    liste = r.json()
    assert [o["id"] for o in liste] == ["P1", "P2", "P3", "P4", "P5", "P6", "P7"]
    for o in liste:
        assert set(o) == {"id", "ad", "avatar_rengi"}
    metin = json.dumps(liste, ensure_ascii=False).lower()
    for yasak in ("kademeli", "asama", "program", "tanidik", "otizm"):
        assert yasak not in metin


def test_resim_havuzu_dokuz_resim():
    havuz = c.get("/api/auth/picture-pool").json()
    assert len(havuz) == 9 and len(set(havuz)) == 9 and "gunes" in havuz


def test_her_ogrencinin_sifresi_farkli_ve_havuzdan():
    sifreler = resimli_sifre.SIFRELER
    assert set(sifreler) == set(state.SINIF)
    assert len({tuple(s) for s in sifreler.values()}) == len(sifreler)
    for s in sifreler.values():
        assert len(s) == 3 and set(s) <= set(resimli_sifre.HAVUZ)
    assert sifreler["P7"] == DENIZ_SIFRE


def test_ozel_kapi_sade_gorunum_ama_kademeli_alan_olusturmaz():
    # Programda olmayan Ada özel kapıdan girer: yalnızca görünüm sadeleşir.
    j = _giris("P1", kapi="ozel").json()
    assert j["sade_gorunum_varsayilan"] is True
    assert state.SINIF["P1"]["kademeli_program"] == {
        "aktif": False,
        "asama": 3,
        "tanidik_akranlar": [],
    }
    # Kapı hiçbir yerde kaydedilmez: öğretmen kartında ve sınıf listesinde yok.
    ogretmen = _baslik(_ogretmen())
    kart = c.get("/api/teacher/students/P1", headers=ogretmen).json()
    assert "kapi" not in json.dumps(kart) and "ozel" not in json.dumps(kart)
    assert "kapi" not in json.dumps(c.get("/api/class", headers=ogretmen).json())


def test_programdaki_ogrenci_ogrenci_kapisindan_da_kademeli_kalir():
    t = _giris("P7", kapi="ogrenci").json()["token"]
    r = c.post("/api/match", json={"ogrenci_id": "P7"}, headers=_baslik(t)).json()
    assert r["ciftler"]
    # Aşama 1: yalnızca tanıdık akranlar (Ada P1, Cemre P3).
    for cift in r["ciftler"]:
        assert {cift["ogrenci_a"], cift["ogrenci_b"]} - {"P7"} <= {"P1", "P3"}


def test_ogretmen_pin():
    assert c.post("/api/auth/teacher-login", json={"pin": "0000"}).status_code == 401
    j = c.post("/api/auth/teacher-login", json={"pin": "1234"}).json()
    assert j["rol"] == "ogretmen" and j["token"]


def test_ogretmen_pin_ortam_degiskeninden(monkeypatch):
    monkeypatch.setenv("OGRETMEN_PIN", "9876")
    assert c.post("/api/auth/teacher-login", json={"pin": "1234"}).status_code == 401
    assert c.post("/api/auth/teacher-login", json={"pin": "9876"}).status_code == 200


def test_cikis_token_siler():
    t = _giris().json()["token"]
    assert c.post("/api/auth/logout", headers=_baslik(t)).json() == {"ok": True}
    assert c.get("/api/auth/me", headers=_baslik(t)).status_code == 401


def test_reset_tokenlari_siler():
    t = _giris().json()["token"]
    ogretmen = _ogretmen()
    r = c.post("/api/reset", headers=_baslik(ogretmen)).json()
    assert c.get("/api/auth/me", headers=_baslik(t)).status_code == 401
    assert c.get("/api/auth/me", headers=_baslik(ogretmen)).status_code == 401
    # Sıfırlayan öğretmenin ekranı kapanmasın diye ona yeni token verilir.
    assert c.get("/api/auth/me", headers=_baslik(r["token"])).json()["rol"] == "ogretmen"
    assert len(oturumlar.TOKENLAR) == 1


# ---------- Yetki ----------


def test_ogrenci_baskasinin_tercihlerini_degistiremez(zorunlu):
    t = _giris().json()["token"]
    tercih = {"sade_mod": True, "yapilandirilmis_sohbet": True, "iletisim": "emoji"}
    for yol in ("/api/students/P3/preferences", "/api/play/preferences/P3"):
        r = c.put(yol, json={**tercih, "ilgi_alani": "uzay"}, headers=_baslik(t))
        assert r.status_code == 403
    assert state.SINIF["P3"]["tercih_profili"]["iletisim"] != "emoji"
    r = c.put("/api/play/preferences/P7", json={**tercih, "ilgi_alani": "uzay"}, headers=_baslik(t))
    assert r.status_code == 200


def test_ogrenci_ozel_uclari_baskasina_kapali(zorunlu):
    h = _baslik(_giris().json()["token"])
    assert c.get("/api/play/flow/P3", headers=h).status_code == 403
    assert c.get("/api/play/plan/P3", headers=h).status_code == 403
    assert c.get("/api/prep/P3", headers=h).status_code == 403
    assert c.post("/api/prep/P3/warmup", headers=h).status_code == 403
    assert c.get("/api/play/decisions?ogrenci=P3", headers=h).status_code == 403
    assert c.get("/api/play/flow/P7", headers=h).status_code == 200
    assert c.get("/api/prep/P7", headers=h).status_code == 200
    assert c.get("/api/play/decisions?ogrenci=P7", headers=h).status_code == 200


def test_baskasinin_provasina_hamle_yapilamaz(zorunlu):
    ada = _baslik(_giris("P1").json()["token"])
    prova = c.post("/api/prep/P1/warmup", headers=ada).json()
    deniz = _baslik(_giris().json()["token"])
    assert c.get(f"/api/prep/warmup/{prova['id']}", headers=deniz).status_code == 403
    r = c.post(f"/api/prep/warmup/{prova['id']}", json={"tur": "mola"}, headers=deniz)
    assert r.status_code == 403


def test_oturum_hamlesi_yalniz_kendi_adina(zorunlu):
    deniz = _baslik(_giris().json()["token"])
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}, headers=deniz)
    assert o.status_code == 200
    oid = o.json()["id"]
    # Deniz, Ada adına hamle yapamaz.
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P1", "tur": "mola"}, headers=deniz)
    assert r.status_code == 403
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "mola"}, headers=deniz)
    assert r.status_code == 200
    # Oturumda olmayan Baran oturumu okuyamaz; Deniz, Ada'nın ipuçlarını isteyemez.
    baran = _baslik(_giris("P2", ["yildiz", "bulut", "kalem"]).json()["token"])
    assert c.get(f"/api/sessions/{oid}", headers=baran).status_code == 403
    assert c.get(f"/api/sessions/{oid}?ogrenci=P1", headers=deniz).status_code == 403
    # Başka iki öğrencinin oturumunu açamaz.
    r = c.post("/api/sessions", json={"ogrenci_a": "P2", "ogrenci_b": "P4"}, headers=deniz)
    assert r.status_code == 403


def test_ogretmen_uclari_ogrenciye_kapali(zorunlu):
    h = _baslik(_giris().json()["token"])
    assert c.get("/api/teacher/overview", headers=h).status_code == 403
    assert c.get("/api/teacher/students/P7", headers=h).status_code == 403
    assert c.get("/api/play/decisions", headers=h).status_code == 403
    assert c.post("/api/play/decisions/undo", headers=h).status_code == 403
    assert c.post("/api/match", json={}, headers=h).status_code == 403
    assert (
        c.post("/api/play/demo/jump/isinma", json={"ogrenci": "P7"}, headers=h).status_code == 403
    )
    assert c.post("/api/reset", headers=h).status_code == 403


def test_ogretmen_tokeniyla_her_sey_yapilir(zorunlu):
    h = _baslik(_ogretmen())
    assert c.get("/api/teacher/overview", headers=h).status_code == 200
    assert c.get("/api/teacher/students/P7", headers=h).status_code == 200
    assert c.get("/api/play/flow/P3", headers=h).status_code == 200
    assert c.get("/api/prep/P3", headers=h).status_code == 200
    assert c.post("/api/match", json={}, headers=h).status_code == 200
    tercih = {"sade_mod": False, "yapilandirilmis_sohbet": True, "iletisim": "emoji"}
    r = c.put("/api/students/P3/preferences", json={**tercih, "ilgi_alani": "uzay"}, headers=h)
    assert r.status_code == 200
    assert (
        c.post("/api/play/demo/jump/isinma", json={"ogrenci": "P7"}, headers=h).status_code == 200
    )


def test_zorunlu_modda_tokensiz_istek_401(zorunlu):
    assert c.get("/api/class").status_code == 401
    assert c.get("/api/play/flow/P7").status_code == 401
    assert c.get("/api/teacher/overview").status_code == 401
    # Sağlık ve giriş uçları girişsiz açıktır.
    assert c.get("/api/saglik").status_code == 200
    assert c.get(f"/api/auth/classes/{KOD}/students").status_code == 200


def test_demo_modunda_tokensiz_istek_ogretmen_sayilir():
    assert c.get("/api/teacher/overview").status_code == 200
    assert c.get("/api/auth/me").json()["rol"] == "ogretmen"


def test_gecersiz_token_her_modda_401():
    h = _baslik("uydurma")
    assert c.get("/api/class", headers=h).status_code == 401
    assert c.get("/api/auth/me", headers=h).status_code == 401


def test_ogrenci_arkadaslarinin_acigini_ve_programini_gormez(zorunlu):
    h = _baslik(_giris("P1").json()["token"])
    sinif = {o["id"]: o for o in c.get("/api/class", headers=h).json()["ogrenciler"]}
    deniz = sinif["P7"]
    assert deniz["aciklar"] == [] and deniz["skorlar"] == {}
    assert deniz["kademeli_program"]["aktif"] is False
    assert deniz["gucluler"]  # güçlü adımlar görünür
    # Kendi verisi eksiksiz gelir.
    assert sinif["P1"]["skorlar"]
