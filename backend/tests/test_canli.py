"""Canlı katman: iki ayrı cihazdan Birlikte Oyna (WebSocket ve yoklama yedeği)."""

import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import state  # noqa: E402
from canli import lobi, mesajlar  # noqa: E402
from main import app  # noqa: E402

c = TestClient(app)
SIFRE = {
    "P1": ["elma", "kedi", "top"],
    "P2": ["yildiz", "bulut", "kalem"],
    "P3": ["kedi", "gunes", "elma"],
    "P7": ["gunes", "agac", "balik"],
}


@pytest.fixture(autouse=True)
def temiz():
    c.post("/api/reset")


def _token(ogrenci):
    r = c.post(
        "/api/auth/login",
        json={"sinif_kodu": "KOPRU5", "ogrenci_id": ogrenci, "resimler": SIFRE[ogrenci]},
    )
    return r.json()["token"]


def _h(token):
    return {"Authorization": f"Bearer {token}"}


def _ws(token):
    return c.websocket_connect(f"/ws/canli?token={token}")


def bekle(ws, tip, kosul=lambda m: True, en_cok=60):
    """İstenen türde ve koşulda mesaj gelene kadar okur; arada gelenleri atlar."""
    for _ in range(en_cok):
        m = ws.receive_json()
        if m["tip"] == tip and kosul(m):
            return m
    raise AssertionError(f"{tip} mesajı gelmedi")


def _canli_oturum(ws_d, ws_a):
    """Deniz ve Ada hazırım der, davete ikisi de evet der; iki taraf da oturumu alır."""
    ws_d.send_json({"tip": "hazirim"})
    ws_a.send_json({"tip": "hazirim"})
    dd = bekle(ws_d, "davet")["davet"]
    da = bekle(ws_a, "davet")["davet"]
    ws_d.send_json({"tip": "davet_yanit", "davet_id": dd["davet_id"], "kabul": True})
    ws_a.send_json({"tip": "davet_yanit", "davet_id": da["davet_id"], "kabul": True})
    od = bekle(ws_d, "oturum")
    oa = bekle(ws_a, "oturum")
    return dd, da, od, oa


def _rest_oturum(td, ta):
    """Yoklama yedeğiyle aynı akış (WebSocket'siz)."""
    c.post("/api/live/ready", json={"hazir": True}, headers=_h(td))
    c.post("/api/live/ready", json={"hazir": True}, headers=_h(ta))
    davet = c.get("/api/live/me", headers=_h(td)).json()["davet"]
    for t in (td, ta):
        c.post(f"/api/live/invites/{davet['davet_id']}", json={"kabul": True}, headers=_h(t))
    return c.get("/api/live/me", headers=_h(td)).json()["oturum"]


# ---------- Davet ve oturum ----------


def test_iki_ogrenci_hazir_deyince_ayni_davet_sonra_oturum():
    td, ta = _token("P7"), _token("P1")
    with _ws(td) as ws_d, _ws(ta) as ws_a:
        dd, da, od, oa = _canli_oturum(ws_d, ws_a)
        assert dd["davet_id"] == da["davet_id"]
        assert dd["arkadas"] == {"id": "P1", "ad": "Ada"}
        assert da["arkadas"] == {"id": "P7", "ad": "Deniz"}
        # Öngörülebilirlik: oyun ve adım sayısı başlamadan önce bellidir.
        assert dd["oyun"].startswith("Isınma oyunu") and dd["adim_sayisi"] == 3
        assert od["oturum"]["id"] == oa["oturum"]["id"]
        o = state.OTURUMLAR[od["oturum"]["id"]]
        assert o["canli"] and set(o["ogrenciler"]) == {"P7", "P1"}
        assert dd["oyun"].endswith(o["oyun"]["ad"])  # davetteki oyun oynanan oyundur
        assert not lobi.HAZIR and not lobi.DAVETLER


def test_oturum_mesajinda_arkadasin_ipuclari_ve_cevap_yok():
    td, ta = _token("P7"), _token("P1")
    with _ws(td) as ws_d, _ws(ta) as ws_a:
        _, _, od, _ = _canli_oturum(ws_d, ws_a)
        o = state.OTURUMLAR[od["oturum"]["id"]]
        metin = json.dumps(od, ensure_ascii=False)
        for ipucu in o["ipuclari"]["P1"]:
            assert ipucu["metin"] not in metin
        for ipucu in o["ipuclari"]["P7"]:
            assert ipucu["metin"] in metin  # kendi ipuçları var
        oyun = od["oturum"]["oyun"]
        for gizli in ("dogru", "ipuclari_a", "ipuclari_b", "eleyenler"):
            assert gizli not in oyun
        assert "ipuclari" not in od["oturum"]


def test_sirasi_olmayanin_hamlesi_hata_ve_durum_degismez():
    td, ta = _token("P7"), _token("P1")
    with _ws(td) as ws_d, _ws(ta) as ws_a:
        _, _, od, oa = _canli_oturum(ws_d, ws_a)
        oid = od["oturum"]["id"]
        assert od["oturum"]["sira"] == "P7"  # kademeli öğrenci başlar
        ipucu = oa["oturum"]["benim_ipuclarim"][0]["id"]
        ws_a.send_json({"tip": "hamle", "oturum_id": oid, "tur": "ipucu_paylas", "deger": ipucu})
        assert bekle(ws_a, "hata")["metin"] == "Sıra arkadaşında"
        assert state.OTURUMLAR[oid]["paylasilan"] == []
        # Sırası olan paylaşınca sıra Ada'ya geçer ve Ada'ya "sira_sende" gider.
        benim = od["oturum"]["benim_ipuclarim"][0]["id"]
        ws_d.send_json({"tip": "hamle", "oturum_id": oid, "tur": "ipucu_paylas", "deger": benim})
        bekle(ws_a, "sira_sende")
        assert state.OTURUMLAR[oid]["sira"] == "P1"


def test_kopma_duraklatir_geri_gelince_surer_ceza_yok():
    td, ta = _token("P7"), _token("P1")
    gecmis = len(state.GECMIS)
    katilim = {i: dict(state.SINIF[i]["katilim"]) for i in ("P7", "P1")}
    with _ws(td) as ws_d:
        with _ws(ta) as ws_a:
            _, _, od, _ = _canli_oturum(ws_d, ws_a)
            oid = od["oturum"]["id"]
        m = bekle(ws_d, "arkadas_baglanti", lambda m: m["bagli"] is False)
        assert m["metin"].startswith("Arkadaşın şu an bağlı değil")
        o = state.OTURUMLAR[oid]
        assert o["durum"] == "duraklatildi" and not o["bitti"] and o["duraklatmalar"] == 1
        assert c.get("/api/teacher/overview").json()["ogrenciler"][-1]["baglanti"] == "duraklatildi"
        # Duraklatmada oyun hamlesi beklemeye alınır (mola ve bitirmek serbest).
        ipucu = od["oturum"]["benim_ipuclarim"][0]["id"]
        ws_d.send_json({"tip": "hamle", "oturum_id": oid, "tur": "ipucu_paylas", "deger": ipucu})
        assert bekle(ws_d, "hata")["metin"].startswith("Arkadaşın şu an bağlı değil")
        with _ws(ta) as ws_a2:
            geri = bekle(ws_a2, "oturum")  # geri dönen son görünümü alır
            assert geri["oturum"]["id"] == oid
            bekle(ws_d, "arkadas_baglanti", lambda m: m["bagli"] is True)
            assert state.OTURUMLAR[oid]["durum"] == "devam"
    assert len(state.GECMIS) == gecmis
    for i in ("P7", "P1"):
        assert state.SINIF[i]["katilim"]["mola"] == katilim[i]["mola"]
        assert state.SINIF[i]["katilim"]["erken_ayrilma"] == katilim[i]["erken_ayrilma"]


def test_davet_reddi_hicbir_sayaca_yazilmaz():
    td, ta = _token("P7"), _token("P1")
    once = json.dumps({i: state.SINIF[i]["katilim"] for i in state.SINIF})
    gecmis, kararlar = len(state.GECMIS), len(state.KARAR_GECMISI)
    with _ws(td) as ws_d, _ws(ta) as ws_a:
        ws_d.send_json({"tip": "hazirim"})
        ws_a.send_json({"tip": "hazirim"})
        d = bekle(ws_d, "davet")["davet"]
        bekle(ws_a, "davet")
        ws_a.send_json({"tip": "davet_yanit", "davet_id": d["davet_id"], "kabul": False})
        kapandi = bekle(ws_d, "davet_kapandi")
        assert kapandi["metin"] == "Bu sefer olmadı, yeni bir arkadaş bakıyoruz."
        bekle(ws_a, "davet_kapandi")
    assert json.dumps({i: state.SINIF[i]["katilim"] for i in state.SINIF}) == once
    assert len(state.GECMIS) == gecmis and len(state.KARAR_GECMISI) == kararlar
    assert not state.OTURUMLAR
    assert "P1" not in lobi.HAZIR  # reddeden bekleme listesinden çıkar, ceza yok


def test_asama0_ogrencisi_cevrimici_eslesmeye_alinmaz():
    state.SINIF["P7"]["kademeli_program"]["asama"] = 0
    td = _token("P7")
    with _ws(td) as ws_d:
        ilk = bekle(ws_d, "durum")
        assert ilk["metin"].startswith("Önce Keşif ve Hazırlık")
        ws_d.send_json({"tip": "hazirim"})
        assert bekle(ws_d, "hata")["metin"].startswith("Önce Keşif ve Hazırlık")
    assert "P7" not in lobi.HAZIR
    r = c.post("/api/live/ready", json={"hazir": True}, headers=_h(td))
    assert r.status_code == 409


def test_tanidik_akran_kurali_cevrimici_eslesmede_de_gecerli():
    td, tb = _token("P7"), _token("P2")  # Baran, Deniz'in tanıdık grubunda değil
    c.post("/api/live/ready", json={"hazir": True}, headers=_h(tb))
    c.post("/api/live/ready", json={"hazir": True}, headers=_h(td))
    me = c.get("/api/live/me", headers=_h(td)).json()
    assert me["davet"] is None and me["varlik"] == "hazir_bekliyor"
    assert me["metin"].startswith("Tanıdık arkadaşların şu an bağlı değil")
    # Tanıdık arkadaşı Cemre gelince davet ona gider.
    tc = _token("P3")
    c.post("/api/live/ready", json={"hazir": True}, headers=_h(tc))
    davet = c.get("/api/live/me", headers=_h(td)).json()["davet"]
    assert davet["arkadas"]["id"] == "P3"
    assert c.get("/api/live/me", headers=_h(tb)).json()["davet"] is None


def test_serbest_yazi_izinle_mesajlar_oturum_bitince_silinir():
    td, ta = _token("P7"), _token("P1")
    o = _rest_oturum(td, ta)
    oid = o["id"]
    gonder = lambda tur, deger: c.post(  # noqa: E731
        "/api/live/messages", json={"oturum_id": oid, "tur": tur, "deger": deger}, headers=_h(td)
    )
    assert gonder("yazi", "Merhaba Ada").status_code == 409
    assert gonder("kalip", "Uydurma cümle").status_code == 409
    assert gonder("kalip", "Merhaba!").status_code == 200
    assert gonder("emoji", "👍 Anladım").status_code == 200
    r = c.put("/api/live/free-text", json={"a": "P1", "b": "P7", "izin": True})
    assert r.status_code == 200
    assert gonder("yazi", "x" * 81).status_code == 409
    assert gonder("yazi", "Merhaba Ada").status_code == 200
    me = c.get("/api/live/me", headers=_h(ta)).json()
    assert [m["deger"] for m in me["mesajlar"]] == ["Merhaba!", "👍 Anladım", "Merhaba Ada"]
    # Oturum bitince yazışma bellekten silinir; GECMIS'te de yoktur.
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "ayril"}, headers=_h(td))
    assert r.status_code == 200
    assert oid not in mesajlar.MESAJLAR
    assert "Merhaba Ada" not in json.dumps(state.GECMIS, ensure_ascii=False)


def test_tokensiz_ya_da_baskasinin_tokeniyla_hamle_yapilamaz(monkeypatch):
    td, ta, tb = _token("P7"), _token("P1"), _token("P2")
    o = _rest_oturum(td, ta)
    oid = o["id"]
    # Başkasının token'ı: REST 403, WebSocket "hata".
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "mola"}, headers=_h(tb))
    assert r.status_code == 403
    with _ws(tb) as ws_b:
        ws_b.send_json({"tip": "hamle", "oturum_id": oid, "tur": "mola"})
        assert bekle(ws_b, "hata")["metin"] == "Bu oturumda değilsin."
    assert state.OTURUMLAR[oid]["mola"] is None
    # Giriş zorunluyken token'sız ya da geçersiz token'la WebSocket açılmaz.
    monkeypatch.setenv("GIRIS_ZORUNLU", "1")
    for adres in ("/ws/canli", "/ws/canli?token=uydurma"):
        with pytest.raises(WebSocketDisconnect), c.websocket_connect(adres) as ws:
            ws.receive_json()
    r = c.post(f"/api/sessions/{oid}", json={"ogrenci": "P7", "tur": "mola"})
    assert r.status_code == 401


def test_oyun_kodu_ile_eslesme():
    td, ta = _token("P7"), _token("P1")
    kod = c.post("/api/live/code", headers=_h(td)).json()["kod"]
    assert len(kod) == 4 and kod.isdigit()
    assert c.post("/api/live/code/0000", headers=_h(ta)).status_code == 409
    assert c.post(f"/api/live/code/{kod}", headers=_h(td)).status_code == 409  # kendi kodu
    davet = c.post(f"/api/live/code/{kod}", headers=_h(ta)).json()["davet"]
    assert davet["arkadas"]["id"] == "P7" and davet["kaynak"] == "kod"
    assert kod not in lobi.KODLAR


def test_ogretmen_kodu_iki_ogrenciyi_bulusturur():
    kod = c.post("/api/live/code").json()["kod"]  # demo modunda token'sız istek öğretmendir
    td, ta = _token("P7"), _token("P3")
    assert c.post(f"/api/live/code/{kod}", headers=_h(td)).json()["davet"] is None
    davet = c.post(f"/api/live/code/{kod}", headers=_h(ta)).json()["davet"]
    assert davet["arkadas"]["id"] == "P7"


def test_ogretmen_eslesmesi_ve_baglanti_durumu():
    td = _token("P7")
    durumlar = {o["id"]: o["baglanti"] for o in c.get("/api/live/class").json()}
    assert set(durumlar.values()) == {"bagli_degil"}
    c.get("/api/live/me", headers=_h(td))
    assert {o["id"]: o["baglanti"] for o in c.get("/api/live/class").json()}["P7"] == "bagli"
    r = c.post("/api/live/pair", json={"a": "P7", "b": "P1"})
    assert r.status_code == 200
    assert c.get("/api/live/me", headers=_h(td)).json()["davet"]["kaynak"] == "ogretmen"
    # Tanıdık olmayan biriyle öğretmen eşleşmesi de kurala uyar.
    assert c.post("/api/live/pair", json={"a": "P2", "b": "P7"}).status_code == 409
    # Öğretmen özetinde yalnızca bağlantı durumu var; duygu ya da etiket yok.
    ozet = c.get("/api/teacher/overview").json()["ogrenciler"]
    assert all(
        o["baglanti"] in {"bagli", "bekliyor", "oturumda", "duraklatildi", "bagli_degil"}
        for o in ozet
    )


def test_ogretmen_uclari_ogrenciye_kapali():
    td = _token("P7")
    assert c.get("/api/live/class", headers=_h(td)).status_code == 403
    assert c.post("/api/live/pair", json={"a": "P7", "b": "P1"}, headers=_h(td)).status_code == 403
    r = c.put("/api/live/free-text", json={"a": "P7", "b": "P1", "izin": True}, headers=_h(td))
    assert r.status_code == 403
