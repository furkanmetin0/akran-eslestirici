"""Arayüz için eklenen uçlar ve LLM bağlantısı."""

import sys
from pathlib import Path

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import ai  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)


def _uzman_istasyonu():
    c.post("/api/reset")
    oz = c.get("/api/teacher/overview").json()
    assert not any(x["tur"] == "asama_gecisi" for x in oz["oneriler"])
    o = c.post(
        "/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1", "tip": "uzman_istasyonu"}
    ).json()
    return o["id"]


def test_saglik():
    r = c.get("/api/saglik").json()
    assert r["durum"] == "çalışıyor" and r["surum"] == "kopruacik-mvp" and "llm" in r


def test_eski_komut_da_yeni_apiyi_baslatir():
    from app.main import app as eski_yol

    r = TestClient(eski_yol).get("/api/class")
    assert r.status_code == 200 and r.json()["ogrenciler"]


def test_ortak_gorev_iki_ogrenci_de_cevaplar_yanlis_can_goturmez():
    oid = _uzman_istasyonu()
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P1", "tur": "ortak_gorev", "deger": 2})
    assert r.status_code == 200 and r.json()["ortak_gorev"]["dogru_mu"] is False
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "ortak_gorev", "deger": 0})
    assert r.json()["ortak_gorev"]["dogru_mu"] is True and not r.json()["bitti"]
    assert "dogru" not in r.json()["kart"]["ortak_gorev"]


def test_ortak_gorev_isinmada_yok():
    c.post("/api/reset")
    oid = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()["id"]
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "ortak_gorev", "deger": 0})
    assert r.status_code == 409


def test_llm_anahtar_yoksa_yedek(monkeypatch):
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    kart, kaynak = ai.kopru_karti({"anlatan": "P5", "ogrenen": "P6", "adim": "M3"})
    assert kaynak == "yedek" and kart["diyalog"]


def _gecerli_kart():
    return ai.KopruKarti.model_validate(ai.state.YEDEK_KARTLAR["M2"]).model_dump()


def test_llm_anthropic_yaniti_ayiklanir(monkeypatch):
    import json

    monkeypatch.setenv("LLM_API_KEY", "test")
    monkeypatch.setenv("LLM_PROVIDER", "anthropic")

    class Yanit:
        def raise_for_status(self):
            pass

        def json(self):
            metin = "```json\n" + json.dumps(_gecerli_kart(), ensure_ascii=False) + "\n```"
            return {"content": [{"type": "text", "text": metin}]}

    gonderilen = {}

    def sahte_post(url, **kw):
        gonderilen["url"], gonderilen["model"] = url, kw["json"]["model"]
        return Yanit()

    monkeypatch.setattr(ai.httpx, "post", sahte_post)
    kart, kaynak = ai.kopru_karti(
        {"anlatan": "P7", "ogrenen": "P1", "adim": "M2", "adim_adi": "Denk kesirleri bulma"}
    )
    assert kaynak == "llm" and kart["diyalog"]
    assert gonderilen["url"].startswith("https://api.anthropic.com")


def test_llm_etiketleyici_dil_reddedilir(monkeypatch):
    kart = _gecerli_kart()
    kart["akran_ipucu"] = "Arkadaşın otizmli olduğu için yavaş konuş."
    monkeypatch.setattr(ai, "llm_kart", lambda g: kart)
    _, kaynak = ai.kopru_karti({"anlatan": "P5", "ogrenen": "P6", "adim": "M3"})
    assert kaynak == "yedek"


def test_yedek_kartlarda_etiketleyici_dil_yok():
    for kart in ai.state.YEDEK_KARTLAR.values():
        ai.KopruKarti.model_validate(kart)
