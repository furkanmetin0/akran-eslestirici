"""Öğretmenin öğrenci eklemesi ve Supabase'e kalıcı yazma (sahte Supabase ile)."""

import json
import sys
from pathlib import Path
from urllib.parse import parse_qs

import httpx
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.cekirdek import durum, veritabani  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)


@pytest.fixture(autouse=True)
def temiz(monkeypatch):
    monkeypatch.delenv("OGRETMEN_PIN", raising=False)
    veritabani.kapat()
    durum.reset()
    yield
    veritabani.kapat()
    durum.reset()


def test_ogretmen_ogrenci_ekler_ve_teshisle_skorlar_dolar():
    r = c.post("/api/teacher/students", json={"ad": "  Zeynep ", "ilgi_alani": "uzay"})
    assert r.status_code == 201
    o = r.json()
    assert o["id"] == "P8" and o["ad"] == "Zeynep"
    assert o["skorlar"] == {"M1": 0.5, "M2": 0.5, "M3": 0.5, "M4": 0.5}
    assert o["aciklar"] == [] and o["gucluler"] == []
    assert o["tercih_profili"]["ilgi_alani"] == "uzay"
    assert not {"tani", "duygu", "kisilik"} & set(o)
    # Panel ve eşleştirme yeni öğrenciyle çalışır
    assert any(x["id"] == "P8" for x in c.get("/api/teacher/overview").json()["ogrenciler"])
    assert c.post("/api/match").status_code == 200
    # Kısa teşhis skorları günceller
    sorular = c.get("/api/topic").json()["sorular"]
    t = c.post("/api/diagnose", json={"ogrenci_id": "P8", "cevaplar": {sorular[0]["id"]: 0}})
    assert t.status_code == 200


def test_ayni_ad_ve_bos_ad_reddedilir():
    assert c.post("/api/teacher/students", json={"ad": "ada"}).status_code == 409
    assert c.post("/api/teacher/students", json={"ad": "   "}).status_code == 422


def test_ad_degistir_ve_sil_tanidik_listesinden_duser():
    assert c.patch("/api/teacher/students/P1", json={"ad": "Ada Nur"}).json()["ad"] == "Ada Nur"
    assert c.delete("/api/teacher/students/P1").status_code == 200
    assert "P1" not in durum.SINIF
    assert durum.SINIF["P7"]["kademeli_program"]["tanidik_akranlar"] == ["P3"]
    assert c.delete("/api/teacher/students/P1").status_code == 404
    # Silinen numara yeniden verilmez
    assert c.post("/api/teacher/students", json={"ad": "Kerem"}).json()["id"] == "P8"


def test_devam_eden_oturumdaki_ogrenci_silinmez():
    c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"})
    assert c.delete("/api/teacher/students/P1").status_code == 409


def test_pin_tanimliysa_gerekir(monkeypatch):
    monkeypatch.setenv("OGRETMEN_PIN", "4321")
    assert c.post("/api/teacher/students", json={"ad": "Mina"}).status_code == 401
    r = c.post("/api/teacher/students", json={"ad": "Mina"}, headers={"X-Ogretmen-Pin": "4321"})
    assert r.status_code == 201


def test_demo_sifirlaninca_eklenen_ogrenci_supabase_acikken_kalir():
    c.post("/api/teacher/students", json={"ad": "Zeynep"})
    durum.reset(eklenenleri_koru=True)
    assert durum.SINIF["P8"]["ad"] == "Zeynep"
    durum.reset()
    assert "P8" not in durum.SINIF


class SahteSupabase:
    """PostgREST'in burada kullanılan kısmı: select, upsert, id=in.(...) ile silme."""

    def __init__(self, ogrenciler=None, kopru=None):
        self.tablolar = {
            "ogrenciler": {s["id"]: s for s in (ogrenciler or [])},
            "kopru": {s["id"]: s for s in (kopru or [])},
        }
        self.yazma = 0

    def __call__(self, istek: httpx.Request) -> httpx.Response:
        tablo = self.tablolar[istek.url.path.rsplit("/", 1)[-1]]
        q = {k: v[0] for k, v in parse_qs(istek.url.query.decode()).items()}
        if istek.method == "GET":
            satirlar = list(tablo.values())
            if "id" in q:
                satirlar = [s for s in satirlar if str(s["id"]) == q["id"].removeprefix("eq.")]
            return httpx.Response(200, json=satirlar)
        if istek.method == "POST":
            assert "merge-duplicates" in istek.headers["Prefer"]
            self.yazma += 1
            for s in json.loads(istek.content):
                tablo[s["id"]] = {**tablo.get(s["id"], {}), **s}
            return httpx.Response(201)
        if istek.method == "DELETE":
            for i in q["id"].removeprefix("in.(").removesuffix(")").split(","):
                tablo.pop(i, None)
            return httpx.Response(204)
        return httpx.Response(405)


def _bagla(sahte):
    veritabani.baglan(
        httpx.Client(base_url="https://x/rest/v1", transport=httpx.MockTransport(sahte))
    )
    veritabani.yukle()


def test_bos_veritabanina_demo_sinifi_yazilir_ve_degisiklikler_kaydedilir():
    sahte = SahteSupabase()
    _bagla(sahte)
    assert set(sahte.tablolar["ogrenciler"]) == {f"P{i}" for i in range(1, 8)}
    assert sahte.tablolar["kopru"][1]["tas"] == 7
    assert c.get("/api/health").json()["veritabani"] == "supabase"

    c.post("/api/teacher/students", json={"ad": "Zeynep"})
    assert sahte.tablolar["ogrenciler"]["P8"]["ad"] == "Zeynep"
    assert sahte.tablolar["ogrenciler"]["P8"]["ogretmen_ekledi"] is True

    c.put("/api/students/P7/ready", json={"hazirim": False})
    assert sahte.tablolar["ogrenciler"]["P7"]["katilim"]["hazirim"] is False

    onceki = sahte.yazma
    c.put("/api/students/P7/ready", json={"hazirim": False})  # değişiklik yok: yazma yok
    assert sahte.yazma == onceki

    c.delete("/api/teacher/students/P8")
    assert "P8" not in sahte.tablolar["ogrenciler"]


def test_yeniden_baslayinca_veritabanindaki_sinif_yuklenir():
    sahte = SahteSupabase()
    _bagla(sahte)
    c.post("/api/teacher/students", json={"ad": "Zeynep"})
    c.post("/api/reset")  # Supabase açıkken eklenen öğrenci kalır
    assert "P8" in sahte.tablolar["ogrenciler"]

    # Sunucu yeniden başlamış gibi: bellek demo sınıfına döner, sonra Supabase'den yüklenir
    veritabani.kapat()
    durum.reset()
    _bagla(sahte)
    assert durum.SINIF["P8"]["ad"] == "Zeynep"
    assert list(durum.SINIF)[-1] == "P8"


def test_ayar_yapistirma_hatalarini_duzeltir(monkeypatch):
    for ad in veritabani.ANAHTAR_ADLARI:
        monkeypatch.delenv(ad, raising=False)
    monkeypatch.setenv("SUPABASE_URL", ' "abc.supabase.co/rest/v1/" ')
    assert veritabani.tani() == "Ortam değişkeni bulunamadı: SUPABASE_SECRET_KEY"
    monkeypatch.setenv("SUPABASE_KEY", "sb_secret_x")
    assert veritabani._ayar() == ("https://abc.supabase.co", "sb_secret_x")


def test_publishable_anahtar_ve_baglanti_hatasi_health_te_gorunur(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://abc.supabase.co")
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "sb_publishable_x")
    assert veritabani.baglan() is False
    assert "publishable" in c.get("/api/health").json()["veritabani_notu"]

    def tablo_yok(istek):
        return httpx.Response(404, json={"code": "PGRST205", "message": "Could not find the table"})

    veritabani.baglan(
        httpx.Client(base_url="https://x/rest/v1", transport=httpx.MockTransport(tablo_yok))
    )
    try:
        veritabani.yukle()
    except Exception as e:
        veritabani.baglanti_hatasi(e)
    r = c.get("/api/health").json()
    assert r["veritabani"] == "bellek" and "sema.sql" in r["veritabani_notu"]
