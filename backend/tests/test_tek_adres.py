"""Tek adres: derlenmiş arayüz / altında, API yolları önce gelir; CORS ayarı .env'den."""

from fastapi import FastAPI
from fastapi.testclient import TestClient

import main


def _uygulama(tmp_path):
    (tmp_path / "index.html").write_text("<!DOCTYPE html><p>arayuz</p>", encoding="utf-8")
    (tmp_path / "assets").mkdir()
    (tmp_path / "assets" / "a.js").write_text("console.log(1)", encoding="utf-8")
    app = FastAPI()

    @app.get("/api/merhaba")
    def merhaba():
        return {"ok": True}

    assert main.arayuzu_bagla(app, tmp_path)
    return TestClient(app)


def test_arayuz_ve_spa_yedegi(tmp_path):
    c = _uygulama(tmp_path)
    assert "arayuz" in c.get("/").text
    assert "arayuz" in c.get("/oyna/derin/yol").text
    assert c.get("/assets/a.js").text == "console.log(1)"


def test_api_yollari_arayuze_dusmez(tmp_path):
    c = _uygulama(tmp_path)
    assert c.get("/api/merhaba").json() == {"ok": True}
    r = c.get("/api/olmayan")
    assert r.status_code == 404
    assert "arayuz" not in r.text


def test_dist_yoksa_baglanmaz(tmp_path):
    assert not main.arayuzu_bagla(FastAPI(), tmp_path / "yok")


def test_izinli_adresler(monkeypatch):
    monkeypatch.delenv("IZINLI_ADRESLER", raising=False)
    assert "http://localhost:5173" in main.izinli_adresler()
    assert "*" not in main.izinli_adresler()
    monkeypatch.setenv("IZINLI_ADRESLER", "https://a.example, https://b.example")
    assert main.izinli_adresler() == ["https://a.example", "https://b.example"]
