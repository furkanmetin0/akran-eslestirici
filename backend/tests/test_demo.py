"""Demonun 5 adımı, sunumdaki sırayla.

Pazar sabahı tek komutla güvence:  python -m pytest -q tests/test_demo.py
"""

import sys
from pathlib import Path

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import app  # noqa: E402

c = TestClient(app)


def test_demo_bes_adim():
    assert c.post("/api/reset").json() == {"ok": True}
    assert not [
        x for x in c.get("/api/teacher/overview").json()["oneriler"] if x["tur"] == "asama_gecisi"
    ]

    # 1) Deniz'in dünyası: tercih profili
    deniz = c.get("/api/students/P7").json()
    assert deniz["tercih_profili"] == {
        "sade_mod": True,
        "yapilandirilmis_sohbet": True,
        "iletisim": "yazili",
        "ilgi_alani": "trenler",
    }

    # 2) Isınma: Yarım harita, Deniz ve tanıdık akranı Ada
    m = c.post("/api/match", json={"ogrenci_id": "P7"}).json()["ciftler"][0]
    assert {m["ogrenci_a"], m["ogrenci_b"]} == {"P7", "P1"} and m["oturum_tipi"] == "isinma"
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    assert o["tip"] == "isinma" and o["sira"] == "P7" and o["oyun"]["tema"] == "trenler"
    assert "dogru" not in o["oyun"]
    oid = o["id"]
    dn = c.get(f"/api/sessions/{oid}", params={"ogrenci": "P7"}).json()["benim_ipuclarim"]
    ad = c.get(f"/api/sessions/{oid}", params={"ogrenci": "P1"}).json()["benim_ipuclarim"]
    assert dn and ad and dn != ad
    assert (
        c.post(
            f"/api/sessions/{oid}",
            json={"ogrenci": "P1", "tur": "ipucu_paylas", "deger": ad[0]["id"]},
        ).status_code
        == 409
    )  # sıra Deniz'de
    c.post(
        f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "ipucu_paylas", "deger": dn[0]["id"]}
    )
    r = c.post(
        f"/api/sessions/{oid}", json={"ogrenci": "P1", "tur": "ipucu_paylas", "deger": ad[0]["id"]}
    ).json()
    assert len(r["paylasilan"]) == 2 and r["sira"] == "P7"
    r = c.post(
        f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "anlama_kontrolu", "deger": 0}
    ).json()
    assert not r["bitti"] and r["anlama_kontrolu"]["dogru_mu"] is False  # yanlış: can yok, devam
    r = c.post(
        f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "anlama_kontrolu", "deger": 1}
    ).json()
    assert r["bitti"] and r["yeni_istasyon"]
    # Öneri, öğrenci kendisi "Hazırım" demeden gelmez.
    oz = c.get("/api/teacher/overview").json()
    assert not any(x["tur"] == "asama_gecisi" for x in oz["oneriler"])
    c.put("/api/students/P7/ready", json={"hazirim": True})

    # 3) Öğretmen kararı: aşama geçişi önerisi -> Uygula
    oz = c.get("/api/teacher/overview").json()
    oneri = next(x for x in oz["oneriler"] if x["tur"] == "asama_gecisi")
    assert (
        oneri["ogrenci"] == "P7"
        and "Aşama 2" in oneri["metin"]
        and oneri["dayanak"].startswith("Bu aşamada 3 oturum, 1 mola")
    )
    c.post(f"/api/teacher/suggestions/{oneri['id']}", json={"karar": "uygula"})
    assert c.get("/api/students/P7").json()["kademeli_program"]["asama"] == 2
    assert all(x["id"] != oneri["id"] for x in c.get("/api/teacher/overview").json()["oneriler"])

    # 4) Uzman istasyonu: Deniz M3'te anlatır, Ada anlama kontrolünü yapar
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    assert o["tip"] == "uzman_istasyonu" and o["odak"] == {
        "adim": "M3",
        "anlatan": "P7",
        "ogrenen": "P1",
    }
    assert o["kart_kaynagi"] == "yedek" and "dogru" not in o["kart"]["anlama_kontrolu"]
    oid = o["id"]
    c.post(
        f"/api/sessions/{oid}",
        json={
            "ogrenci": "P7",
            "tur": "aciklama",
            "deger": "Payları aynıysa paydası küçük olan büyüktür.",
        },
    )
    c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "sira_gec"})
    r = c.post(
        f"/api/sessions/{oid}", json={"ogrenci": "P1", "tur": "anlama_kontrolu", "deger": 1}
    ).json()
    assert r["bitti"] and r["kopru_tasi"]
    assert r["skor_degisimi"] == {"ogrenci": "P1", "adim": "M3", "eski": 0.4, "yeni": 0.65}

    # 5) Sınıf köprüsü tamamlandı
    kopru = c.get("/api/teacher/overview").json()["sinif_koprusu"]
    assert kopru["tamamlandi"] and kopru["tas"] == kopru["hedef"]


def test_mola_ve_devam():
    c.post("/api/reset")
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "mola"}).json()
    assert r["mola"] == "P7" and "mola" in r["es_karti"]
    assert c.get("/api/students/P7").json()["katilim"]["mola"] == 2
    assert (
        c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "sira_gec"}).status_code == 409
    )
    c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "devam"})
    assert (
        c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "sira_gec"}).status_code == 200
    )


def test_tanidik_olmayan_akranla_oturum_acilmaz():
    c.post("/api/reset")
    assert c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P2"}).status_code == 409


def test_bridge_card_llm_yoksa_yedek():
    c.post("/api/reset")
    r = c.post("/api/bridge-card", json={"ogrenci_a": "P5", "ogrenci_b": "P6"}).json()
    assert r["kaynak"] == "yedek" and r["kart"]["diyalog"]


def test_llm_bozuk_json_donerse_yedek(monkeypatch):
    import ai

    monkeypatch.setattr(ai, "llm_kart", lambda g: {"diyalog": "bozuk"})
    kart, kaynak = ai.kopru_karti({"anlatan": "P7", "ogrenen": "P1", "adim": "M3"})
    assert kaynak == "yedek"
    gecerli = ai.KopruKarti.model_validate(ai.state.YEDEK_KARTLAR["M1"]).model_dump()
    monkeypatch.setattr(ai, "llm_kart", lambda g: gecerli)
    assert ai.kopru_karti({"anlatan": "P7", "ogrenen": "P1", "adim": "M3"})[1] == "llm"
