"""Hazırlık köşesi: içerik, durum, prova arkadaşı, sohbet kalıpları, anlatma provası."""

import copy
import importlib.util
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

KOK = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "backend"))
import ai  # noqa: E402
import state  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)

_spec = importlib.util.spec_from_file_location(
    "icerik_kontrol", KOK / "scripts" / "icerik_kontrol.py"
)
icerik_kontrol = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(icerik_kontrol)


@pytest.fixture(autouse=True)
def temiz():
    c.post("/api/reset")


# ---------- A1: içerik ve durum ----------


def test_reset_sonrasi_hazirlik_demo_degerleri():
    h = state.HAZIRLIK["P7"]
    assert {k: h[k] for k in ("tur_tamam", "isinma", "kalip", "anlatma")} == {
        "tur_tamam": True,
        "isinma": 2,
        "kalip": 1,
        "anlatma": 1,
    }
    assert h["son"] < state.simdi()
    assert set(state.HAZIRLIK) == {"P7"}  # diğer öğrencilerde kayıt yok
    state.HAZIRLIK["P7"]["isinma"] = 9
    state.PROVA_OTURUMLARI["h1"] = {}
    state.KALIP_TURLARI["k1"] = {}
    c.post("/api/reset")
    assert state.HAZIRLIK["P7"]["isinma"] == 2
    assert not state.PROVA_OTURUMLARI and not state.KALIP_TURLARI


def test_hazirlik_icerigi_denetimden_gecer():
    assert icerik_kontrol.denetle_hazirlik() == []
    assert len(state.HAZIRLIK_TURU) == 7 and len(state.SOHBET_KALIPLARI) == 8
    assert icerik_kontrol.YASAK == ai.YASAK_IFADELER


def test_eleyenler_dogru_secenegi_elemez_ve_her_yanlisi_kapsar():
    for g in state.ISINMA_OYUNLARI:
        yanlislar = {str(i) for i in range(len(g["secenekler"])) if i != g["dogru"]}
        assert set(g["eleyenler"]) == yanlislar, g["id"]
        ipuclari = {i["id"] for i in g["ipuclari_a"] + g["ipuclari_b"]}
        assert set(g["eleyenler"].values()) <= ipuclari, g["id"]


def test_icerik_denetimi_hatali_icerigi_yakalar(monkeypatch):
    gercek = icerik_kontrol._oku

    def bozuk(ad):
        veri = copy.deepcopy(gercek(ad))
        if ad == "isinma_oyunlari.json":
            veri[0]["eleyenler"] = {"0": "z9"}
        elif ad == "sohbet_kaliplari.json":
            for s in veri[0]["secenekler"]:
                s["ise_yarar"] = False
            veri[1]["secenekler"][0]["aciklama"] = "Bu kötü bir cevap."
        elif ad == "hazirlik_turu.json":
            veri[0]["hedef"] = "uc"
        return veri

    monkeypatch.setattr(icerik_kontrol, "_oku", bozuk)
    hatalar = "\n".join(icerik_kontrol.denetle_hazirlik())
    assert "eleyenler her yanlış" in hatalar and "'z9' ipucu yok" in hatalar
    assert "en az bir seçenek işe yarar" in hatalar and "yargılayıcı" in hatalar
    assert "hedef şunlardan biri" in hatalar


def test_birlikte_oyna_gorunumunde_eleyenler_gizli():
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    assert "eleyenler" not in o["oyun"] and "dogru" not in o["oyun"]


# ---------- A2: prova arkadaşı ----------


def _prova(ogrenci="P7"):
    return c.post(f"/api/prep/{ogrenci}/warmup").json()


def _hamle(pid, tur, deger=None):
    return c.post(f"/api/prep/warmup/{pid}", json={"tur": tur, "deger": deger})


def _dogru_metin(pid):
    o = state.PROVA_OTURUMLARI[pid]
    return o["oyun"]["secenekler"][o["oyun"]["dogru"]]


def test_prova_temadan_ters_siradaki_oyunu_acar_ve_cevabi_gizler():
    p = _prova()
    assert p["oyun"]["id"] == "tren-2"  # akranla ilk oyun tren-1; prova onunla çakışmaz
    assert p["sira"] == "ogrenci" and p["paylasilan"] == []
    assert [i["id"] for i in p["benim_ipuclarim"]] == ["a1", "a2"]
    duz = str(p)
    for gizli in ("dogru", "eleyenler", "ipuclari_b", "prova_ipuclari", "b1"):
        assert gizli not in duz
    assert "bilgisayar programıdır" in p["prova_aciklamasi"]
    assert c.get(f"/api/prep/warmup/{p['id']}").json() == p
    # Akran oturumu yine ilk oyunu açar.
    o = c.post("/api/sessions", json={"ogrenci_a": "P7", "ogrenci_b": "P1"}).json()
    assert o["oyun"]["id"] == "tren-1"


def test_prova_arkadasi_sirayla_ipucu_paylasir_sonra_sen_sec_der():
    pid = _prova()["id"]
    r = _hamle(pid, "ipucu_paylas", "a1").json()
    assert r["prova_hamlesi"]["kim"] == "prova" and r["prova_hamlesi"]["tur"] == "ipucu"
    assert r["prova_hamlesi"]["metin"].startswith("Benim ipucum şu:")
    assert r["bekle_ms"] == 1200 and r["oturum"]["sira"] == "ogrenci"
    assert len(r["oturum"]["paylasilan"]) == 2 and r["oturum"]["prova_kalan_ipucu"] == 1
    r = _hamle(pid, "ipucu_paylas", "a2").json()
    assert r["oturum"]["prova_kalan_ipucu"] == 0
    r = _hamle(pid, "hazir_cumle", "Senin ipucun ne?").json()
    assert "Sen seç" in r["prova_hamlesi"]["metin"]
    dogru = _dogru_metin(pid)
    assert all(dogru not in p["metin"] for p in r["oturum"]["paylasilan"])
    assert _hamle(pid, "ipucu_paylas", "a1").status_code == 409  # zaten paylaşıldı


def test_prova_serbest_metni_reddeder_emojiyi_kabul_eder():
    pid = _prova()["id"]
    r = _hamle(pid, "hazir_cumle", "Benim adım Deniz, okulum ...")
    assert r.status_code == 409 and "hazır cümlelerden" in r.json()["detail"]
    assert _hamle(pid, "hazir_cumle", "👍 Anladım").status_code == 200
    assert "Benim adım Deniz" not in str(state.PROVA_OTURUMLARI)


def test_yanlis_cevap_bitirmez_ve_eleyen_ipucunu_vurgular():
    pid = _prova()["id"]  # tren-2: doğru 2; 1. seçeneği b1 (prova arkadaşında) eler
    r = _hamle(pid, "cevap", 1).json()
    assert not r["oturum"]["bitti"] and r["vurgu"] == "b1"
    assert r["prova_hamlesi"]["metin"] == "Benim ipucum şu: Trende 6 vagon vardır."
    assert "paylaşayım" in r["mesaj"]
    r = _hamle(pid, "cevap", 0).json()  # 0. seçeneği a1 (öğrencinin kendi ipucu) eler
    assert r["vurgu"] == "a1" and r["prova_hamlesi"] is None and "yeniden okuyalım" in r["mesaj"]
    assert "deneme" not in r["oturum"]  # doğru/yanlış sayacı yok
    assert state.HAZIRLIK["P7"]["isinma"] == 2


def test_dogru_cevap_bitirir_ve_sayilir():
    pid = _prova()["id"]
    once = state.HAZIRLIK["P7"]["son"]
    r = _hamle(pid, "cevap", 2).json()
    assert r["oturum"]["bitti"] and r["oturum"]["basarili"] and "Birlikte bulduk" in r["mesaj"]
    assert state.HAZIRLIK["P7"]["isinma"] == 3 and state.HAZIRLIK["P7"]["son"] > once
    assert _dogru_metin(pid) not in r["mesaj"]
    assert _hamle(pid, "cevap", 2).status_code == 409
    assert _prova()["oyun"]["id"] == "tren-1"  # ikinci prova başka oyun


def test_mola_devam_ve_bugunluk_bitir():
    pid = _prova()["id"]
    r = _hamle(pid, "mola").json()
    assert r["oturum"]["mola"] and r["prova_hamlesi"]["metin"] == "Tamam, bekliyorum."
    assert _hamle(pid, "ipucu_paylas", "a1").status_code == 409
    assert _hamle(pid, "cevap", 2).status_code == 409
    assert not _hamle(pid, "devam").json()["oturum"]["mola"]
    r = _hamle(pid, "ayril").json()
    assert r["oturum"]["bitti"] and r["oturum"]["ayrildi"] and not r["oturum"]["basarili"]
    assert state.HAZIRLIK["P7"]["isinma"] == 2  # bitirilen prova sayılmaz


def test_prova_yeni_ogrencide_kayit_acar():
    pid = _prova("P4")["id"]
    _hamle(pid, "cevap", state.PROVA_OTURUMLARI[pid]["oyun"]["dogru"])
    assert state.HAZIRLIK["P4"]["isinma"] == 1 and state.HAZIRLIK["P4"]["kalip"] == 0
    assert c.post("/api/prep/P99/warmup").status_code == 404
    assert c.get("/api/prep/warmup/h99").status_code == 409


# ---------- A2: sohbet kalıpları, tur, panel özeti ----------


def test_sohbet_kaliplari_ise_yarari_secimden_once_gizler():
    d = c.get("/api/prep/phrases").json()
    assert len(d) == 8 and isinstance(d[0]["secenekler"][0], str)
    assert "ise_yarar" not in str(d) and "aciklama" not in str(d)


def test_sohbet_kalibi_secimi_ve_sayaci():
    t1 = c.post("/api/prep/P7/phrases/start").json()["tur"]
    r = c.post("/api/prep/P7/phrases", json={"tur": t1, "durum": "anlamadin", "secim": 2}).json()
    assert r["secilen"]["ise_yarar"] is False and r["secilen"]["aciklama"]
    assert [x["no"] for x in r["ise_yarayanlar"]] == [0, 1]
    c.post("/api/prep/P7/phrases", json={"tur": t1, "durum": "hizli", "secim": 0})
    assert state.HAZIRLIK["P7"]["kalip"] == 2  # aynı turda bir kez
    t2 = c.post("/api/prep/P7/phrases/start").json()["tur"]
    c.post("/api/prep/P7/phrases", json={"tur": t2, "durum": "hizli", "secim": 0})
    assert state.HAZIRLIK["P7"]["kalip"] == 3
    hatali = [
        {"tur": "k99", "durum": "hizli", "secim": 0},
        {"tur": t2, "durum": "yok", "secim": 0},
        {"tur": t2, "durum": "hizli", "secim": 7},
    ]
    for govde in hatali:
        assert c.post("/api/prep/P7/phrases", json=govde).status_code == 409
    assert c.post("/api/prep/P1/phrases", json={**hatali[1], "durum": "hizli"}).status_code == 409


def test_uygulama_turu_ve_panel_ozeti():
    adimlar = c.get("/api/prep/tour").json()
    assert [a["hedef"] for a in adimlar][-1] == "bitir"
    oz = c.get("/api/prep/P4").json()
    assert [i["durum"] for i in oz["istasyonlar"]] == ["denenmedi"] * 4
    assert oz["siradaki"]["id"] == "tur" and not oz["oneriliyor"]
    assert "bilgisayar programıdır" in oz["prova_aciklamasi"]
    oz = c.post("/api/prep/P4/tour/complete").json()
    assert oz["istasyonlar"][0]["durum"] == "denendi" and oz["siradaki"]["id"] == "isinma"
    oz = c.get("/api/prep/P7").json()
    assert oz["oneriliyor"] and oz["siradaki"] is None  # Deniz Aşama 1'de, hepsini denemiş
    assert "isinma" not in oz and "kalip" not in oz  # öğrenciye sayı değil durum gösterilir


def test_hazirlik_asama_0_ve_1_de_onerilir():
    c.post("/api/teacher/students/P7/stage", json={"yon": "geri"})
    assert c.get("/api/prep/P7").json()["oneriliyor"]
    c.post("/api/teacher/students/P7/stage", json={"yon": "ileri"})
    c.post("/api/teacher/students/P7/stage", json={"yon": "ileri"})
    assert not c.get("/api/prep/P7").json()["oneriliyor"]  # Aşama 2


# ---------- A3: anlatma provası ----------

ANLATIM = "Paydalar aynıysa payı büyük olan kesir daha büyüktür. Zürafa7319 örneği."


class _Yanit:
    def __init__(self, govde):
        self.govde = govde

    def raise_for_status(self):
        pass

    def json(self):
        return {"content": [{"type": "text", "text": self.govde}]}


def _llm_ac(monkeypatch, govde=None, hata=None):
    """Sahte Anthropic yanıtı; çağrı sayısını döner."""
    monkeypatch.setenv("LLM_API_KEY", "test")
    monkeypatch.setenv("LLM_PROVIDER", "anthropic")
    cagri = {"n": 0}

    def sahte_post(url, **kw):
        cagri["n"] += 1
        if hata:
            raise hata
        return _Yanit(govde)

    monkeypatch.setattr(ai.httpx, "post", sahte_post)
    return cagri


def _json(d):
    import json

    return json.dumps(d, ensure_ascii=False)


def _anlat(metin=ANLATIM, adim="M3"):
    return c.post("/api/prep/P7/explain", json={"adim": adim, "metin": metin})


def test_anahtar_yoksa_hazir_geri_bildirim(monkeypatch):
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    r = _anlat().json()
    assert r["tamam"] and r["kaynak"] == "yedek"
    assert r["geri_bildirim"] and r["arkadasin_sorusu"] and r["kapanis"]
    assert state.HAZIRLIK["P7"]["anlatma"] == 2


def test_llm_yaniti_ve_json_blogu_ayristirilir(monkeypatch):
    govde = (
        '```json\n{"geri_bildirim": "Paydaları karşılaştırmayı net anlattın.", '
        '"arkadasin_sorusu": "Paydalar farklıysa ne yaparız?", "ipucu": null}\n```'
    )
    cagri = _llm_ac(monkeypatch, govde)
    r = _anlat().json()
    assert r["kaynak"] == "llm" and r["geri_bildirim"].startswith("Paydaları") and cagri["n"] == 1
    assert r["ipucu"] is None


def test_zaman_asiminda_sekiz_saniyeden_once_yedek(monkeypatch):
    import time

    _llm_ac(monkeypatch, hata=ai.httpx.TimeoutException("zaman aşımı"))
    bas = time.monotonic()
    r = _anlat().json()
    assert r["kaynak"] == "yedek" and time.monotonic() - bas < ai.ZAMAN_ASIMI_SN

    # Yanıt hiç gelmezse de havuzun zaman aşımı yedeğe düşürür.
    monkeypatch.setattr(ai, "ZAMAN_ASIMI_SN", 0.2)
    monkeypatch.setattr(ai, "llm_prova", lambda g: time.sleep(1) or {})
    bas = time.monotonic()
    assert _anlat().json()["kaynak"] == "yedek" and time.monotonic() - bas < 1


@pytest.mark.parametrize(
    "geri",
    [
        "Bu anlatım için sana 8 puan veriyorum.",
        "Bu not hakkında konuşalım.",
        "Anlatımın kötü değil.",
        "Arkadaşın otizmli olabilir, yavaş anlat.",
    ],
)
def test_yargilayici_ya_da_etiketleyici_yanit_yedege_duser(monkeypatch, geri):
    _llm_ac(monkeypatch, _json({"geri_bildirim": geri, "arkadasin_sorusu": "Neden?"}))
    assert _anlat().json()["kaynak"] == "yedek"


def test_uzun_yanit_semaya_uymaz(monkeypatch):
    uzun = "a" * 221
    _llm_ac(monkeypatch, _json({"geri_bildirim": uzun, "arkadasin_sorusu": "Neden?"}))
    assert _anlat().json()["kaynak"] == "yedek"


def test_kisa_metinde_yapay_zeka_cagrilmaz(monkeypatch):
    cagri = _llm_ac(monkeypatch, "{}")
    r = _anlat("Kısa.").json()
    assert not r["tamam"] and r["mesaj"] == "Bir cümle daha yazar mısın?"
    assert cagri["n"] == 0 and state.HAZIRLIK["P7"]["anlatma"] == 1
    assert _anlat("a" * 401).status_code == 409
    assert _anlat(adim="M9").status_code == 409


def test_kisa_anlatimda_yedek_ipucu_ekler(monkeypatch):
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    assert _anlat("Paydaya bak.").json()["ipucu"]
    assert _anlat(ANLATIM * 3).json()["ipucu"] is None


def test_ogrencinin_metni_hicbir_yerde_saklanmaz(monkeypatch):
    import json

    monkeypatch.delenv("LLM_API_KEY", raising=False)
    _anlat()
    for ad in dir(state):
        deger = getattr(state, ad)
        if isinstance(deger, dict | list | set | tuple):
            assert "Zürafa7319" not in json.dumps(deger, ensure_ascii=False, default=str), ad


def test_anlatma_adimlari_guclu_once():
    adimlar = c.get("/api/prep/P7").json()["anlatma_adimlari"]
    assert [(a["id"], a["guclu"]) for a in adimlar] == [
        ("M3", True),
        ("M1", True),
        ("M2", False),
        ("M4", False),
    ]
    assert "skor" not in str(adimlar)
    assert {a["id"] for a in adimlar} == {"M1", "M2", "M3", "M4"}


def test_yargi_listesi_icerik_denetimiyle_ayni():
    assert icerik_kontrol.YARGI == ai.YARGI_IFADELERI
    for adim in ("M1", "M2", "M3", "M4"):
        for k in state.YEDEK_PROVALAR["adimlar"][adim]:
            ai.ProvaGeriBildirimi.model_validate(k)


# ---------- A4: kademeli köprüye bağlama ----------


def _asama0_ogrencisi():
    """P4'ü onaylarla programa alır (Aşama 0), tanıdık grubu kurar, keşfi bitirir, hazırım der."""
    c.put(
        "/api/teacher/students/P4/program",
        json={"aktif": True, "aile_onayi": True, "ogrenci_onayi": True},
    )
    c.put("/api/teacher/students/P4/familiar", json={"akranlar": ["P2"], "akran_onayi": True})
    c.post("/api/play/discovery/P4/complete")
    c.put("/api/play/ready/P4", json={"hazirim": True})


def _asama_onerisi(ogrenci):
    return [
        x
        for x in c.get("/api/play/decisions").json()["bekleyen"]
        if x["tur"] == "asama_gecisi" and x["ogrenci"] == ogrenci
    ]


def test_asama0_isinma_provasi_olmadan_oneri_gelmez():
    _asama0_ogrencisi()
    assert _asama_onerisi("P4") == []
    k = c.get("/api/teacher/students/P4").json()
    kosul = {x["ad"]: (x["tamam"], x["deger"]) for x in k["kademeli"]["gecis_kosullari"]}
    assert kosul["En az 1 ısınma provası"] == (False, "0")
    assert kosul["Keşif ekranı tamamlandı"][0] and kosul['Öğrenci "hazırım" dedi'][0]


def test_bir_isinma_provasi_bitince_oneri_gelir():
    _asama0_ogrencisi()
    pid = _prova("P4")["id"]
    _hamle(pid, "ayril")  # bitirilen prova sayılmaz
    assert _asama_onerisi("P4") == []
    pid = _prova("P4")["id"]
    _hamle(pid, "cevap", state.PROVA_OTURUMLARI[pid]["oyun"]["dogru"])
    oneri = _asama_onerisi("P4")
    assert len(oneri) == 1 and "Aşama 1" in oneri[0]["metin"]
    assert "1 ısınma provası" in oneri[0]["dayanak"]
    adim = c.get("/api/play/steps/ogretmen_karari", params={"ogrenci": "P4"}).json()
    assert {x["ad"]: x["tamam"] for x in adim["canli"]["kosullar"]}["En az 1 ısınma provası"]


def test_asama1_kosullari_hazirliktan_etkilenmez():
    k = c.get("/api/teacher/students/P7").json()
    adlar = [x["ad"] for x in k["kademeli"]["gecis_kosullari"]]
    assert "En az 1 ısınma provası" not in adlar
    pid = _prova()["id"]
    _hamle(pid, "cevap", state.PROVA_OTURUMLARI[pid]["oyun"]["dogru"])
    k2 = c.get("/api/teacher/students/P7").json()
    assert k2["kademeli"]["gecis_kosullari"] == k["kademeli"]["gecis_kosullari"]


def test_ogrenci_kartinda_hazirlik_sayilari_metin_yok(monkeypatch):
    monkeypatch.delenv("LLM_API_KEY", raising=False)
    _anlat()
    h = c.get("/api/teacher/students/P7").json()["hazirlik"]
    assert set(h) == {"tur_tamam", "isinma", "kalip", "anlatma", "son"}
    assert h["anlatma"] == 2 and h["isinma"] == 2 and h["tur_tamam"]
    assert c.get("/api/teacher/students/P4").json()["hazirlik"] == {
        "tur_tamam": False,
        "isinma": 0,
        "kalip": 0,
        "anlatma": 0,
        "son": None,
    }
    assert "P4" not in state.HAZIRLIK  # kartı okumak kayıt açmaz
