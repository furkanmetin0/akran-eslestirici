"""Gemini bağlantısı: gerçek ağ çağrısı yapılmaz, httpx.post taklit edilir."""

import json
import sys
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.yapay_zeka import gemini, ipucu, kart  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)

KART = {
    "diyalog": [
        {
            "kim": "anlatan",
            "metin": "Şimdi sen anlat: Payları aynı iki kesri nasıl karşılaştırırsın?",
        },
        {"kim": "ogrenen", "metin": "Şimdi sen sor: Paydası küçük olan neden büyük?"},
        {"kim": "anlatan", "metin": "Şimdi sen göster: Bir yolu 4 ve 6 parçaya böl."},
        {"kim": "ogrenen", "metin": "Şimdi sen söyle: Anladığını kendi cümlenle yaz."},
    ],
    "hazir_cumleler": ["Tekrar anlatır mısın?", "Anladım.", "Bir örnek verir misin?"],
    "ortak_gorev": {
        "soru": "Bir tren yolun 2/3'ünü, diğeri 2/7'sini gitti. Hangisi daha çok gitti?",
        "secenekler": ["Birinci tren", "İkinci tren", "İkisi eşit"],
        "dogru": 0,
    },
    "akran_ipucu": "Kısa cümleler kullan.",
}


class _Yanit:
    def __init__(self, veri, durum=200):
        self.status_code = durum
        self._veri = veri

    def json(self):
        return self._veri


def _gemini_yaniti(nesne):
    metin = json.dumps(nesne, ensure_ascii=False)
    return _Yanit({"candidates": [{"content": {"parts": [{"text": metin}]}}]})


@pytest.fixture(autouse=True)
def temiz(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    c.post("/api/reset")


def _uzman_oturumu():
    return c.post(
        "/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1", "tip": "uzman_istasyonu"}
    ).json()


def test_anahtar_yoksa_gemini_cagrilmaz(monkeypatch):
    def patla(*a, **k):
        raise AssertionError("ağa çıkılmamalı")

    monkeypatch.setattr(httpx, "post", patla)
    o = _uzman_oturumu()
    assert o["kart_kaynagi"] == "yedek"
    assert "kapalı" in c.get("/api/health").json()["yapay_zeka"]


def test_kart_geminiden_gelir_anlama_kontrolu_havuzdan(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-anahtari")
    gonderilen = {}

    def sahte(url, headers, json, timeout):
        gonderilen.update(url=url, headers=headers, govde=json)
        return _gemini_yaniti(KART)

    monkeypatch.setattr(httpx, "post", sahte)
    o = _uzman_oturumu()
    assert o["kart_kaynagi"] == "llm"
    assert o["kart"]["diyalog"][0]["metin"] == KART["diyalog"][0]["metin"]
    # Puanlanan soru demo ikilisinin sabit sorusu: doğrusu 2/5
    assert o["kart"]["anlama_kontrolu"]["secenekler"] == ["2/9", "2/5", "İkisi eşit"]
    # Anahtar başlıkta gider; istek metninde öğrenci adı ya da kimliği yok
    assert gonderilen["headers"]["x-goog-api-key"] == "test-anahtari"
    istek = json.dumps(gonderilen["govde"], ensure_ascii=False)
    assert "Deniz" not in istek and "P7" not in istek and "test-anahtari" not in istek
    assert "gemini" in c.get("/api/health").json()["yapay_zeka"]
    assert "test-anahtari" not in c.get("/api/health").text


@pytest.mark.parametrize(
    "yanit",
    [
        _Yanit({}, 500),
        _gemini_yaniti({"diyalog": "eksik"}),
        _gemini_yaniti({**KART, "akran_ipucu": "Otizm hakkında bilgi"}),
        _Yanit({"candidates": [{"content": {"parts": [{"text": "JSON değil"}]}}]}),
    ],
)
def test_bozuk_yanit_yedek_karta_duser(monkeypatch, yanit):
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    monkeypatch.setattr(httpx, "post", lambda *a, **k: yanit)
    assert _uzman_oturumu()["kart_kaynagi"] == "yedek"


def test_yanlis_cevapta_adim_adim_ipucu(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    sira = iter(
        [
            _gemini_yaniti(KART),
            _gemini_yaniti({"ipucu": "Önce paylara bak. Sonra paydalara bak."}),
            _gemini_yaniti({"ipucu": "Paylar aynı. Paydası küçük olan parça daha büyüktür."}),
        ]
    )
    monkeypatch.setattr(httpx, "post", lambda *a, **k: next(sira))
    o = _uzman_oturumu()
    oid = o["id"]
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P1", "tur": "anlama_kontrolu", "deger": 0})
    r = r.json()
    assert r["ipucu_acildi"] and r["adim_ipuclari"] == [
        {"metin": "Önce paylara bak. Sonra paydalara bak.", "kaynak": "llm"}
    ]
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P1", "tur": "ipucu_iste"}).json()
    assert len(r["adim_ipuclari"]) == 2 and not r["bitti"]
    # Anlatan ipucu istemez
    assert (
        c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "ipucu_iste"}).status_code
        == 409
    )
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P1", "tur": "anlama_kontrolu", "deger": 1})
    assert r.json()["bitti"]


def test_cevabi_soyleyen_ipucu_reddedilir(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    monkeypatch.setattr(
        httpx, "post", lambda *a, **k: _gemini_yaniti({"ipucu": "Cevap 2/5 olmalı."})
    )
    girdi = {
        "adim": "M3",
        "adim_adi": "Kesirleri karşılaştırma",
        "soru": "Hangisi daha büyüktür?",
        "secenekler": ["2/9", "2/5", "İkisi eşit"],
        "dogru": 1,
        "secilen": 0,
        "onceki": [],
        "hazir_ipucu": "Payları aynı.",
    }
    assert ipucu.ipucu(girdi) == (ipucu.KURAL_IPUCLARI["M3"][0], "kural")
    girdi["onceki"] = ipucu.KURAL_IPUCLARI["M3"][:2]
    assert ipucu._kural_ipucu(girdi) == "Payları aynı."
    # 12/5 gibi başka bir sayı cevabı söylemek sayılmaz
    assert not ipucu._cevabi_soyluyor("12/5 ile 2/50 farklıdır", girdi["secenekler"], 1)


def test_kurali_ipuclari_tekrar_etmez():
    girdi = {"adim": "M2", "onceki": [], "hazir_ipucu": ""}
    verilen = []
    for _ in range(5):
        verilen.append(ipucu._kural_ipucu({**girdi, "onceki": verilen}))
    assert len(set(verilen[:3])) == 3 and verilen[-1] == ipucu.GENEL_IPUCU


def test_json_kod_blogu_ayiklanir():
    assert gemini._json_ayikla('```json\n{"a": 1}\n```') == {"a": 1}
    assert kart.ILGI_ADLARI["uzay"]
