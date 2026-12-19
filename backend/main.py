"""KöprüAçık API.  Çalıştır: uvicorn main:app --reload  ->  http://127.0.0.1:8000/docs"""

import logging
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import APIRouter, Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

import ai
import engine
import ogretmen
import oturum
import state
from birlikte_oyna import eslesme, tercihler
from birlikte_oyna.router import router as birlikte_oyna_router
from canli.baglantilar import yonetici
from canli.router import router as canli_router
from canli.ws import router as canli_ws_router
from hazirlik.router import router as hazirlik_router
from kimlik import oturumlar
from kimlik.bagimliliklar import (
    Kullanici,
    Ogretmen,
    giris_zorunlu,
    ogrenci_izni,
    ogretmen_gerekli,
    ogretmen_mi,
    yol_yetkisi,
)
from kimlik.router import pin_ayarli_mi
from kimlik.router import router as kimlik_router
from models import DiagnoseIn, HamleIn, HazirimIn, KararIn, KartIn, MatchIn, OturumIn, TercihProfili
from ogretmen_paneli.router import router as ogretmen_paneli_router

YEREL = {"127.0.0.1", "localhost", "::1"}
VARSAYILAN_ADRESLER = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000"


def izinli_adresler():
    """CORS: .env'deki IZINLI_ADRESLER (virgülle), yoksa yalnızca yerel adresler."""
    ham = os.environ.get("IZINLI_ADRESLER", "").strip() or VARSAYILAN_ADRESLER
    return [a.strip() for a in ham.split(",") if a.strip()]


def disariya_acik():
    """Sunucu yerel olmayan bir adreste mi dinliyor (--host 0.0.0.0, Render, Railway)?"""
    if os.environ.get("RENDER") or os.environ.get("RAILWAY_ENVIRONMENT"):
        return True
    arg = sys.argv
    return (
        "--host" in arg
        and arg.index("--host") + 1 < len(arg)
        and arg[arg.index("--host") + 1] not in YEREL
    )


@asynccontextmanager
async def _yasam(_app):
    log = logging.getLogger("uvicorn.error")
    if not pin_ayarli_mi():
        log.warning(
            "OGRETMEN_PIN ayarlı değil: demo PIN'i 1234 kullanılıyor. .env dosyasında değiştirin."
        )
    if disariya_acik() and not giris_zorunlu():
        log.warning(
            "Sunucu dışarıya açık ama GIRIS_ZORUNLU=0: token'sız istekler öğretmen sayılır. "
            "Çevrimiçi yayında GIRIS_ZORUNLU=1 ve OGRETMEN_PIN ayarlayın."
        )
    yield


app = FastAPI(title="KöprüAçık Backend", lifespan=_yasam)
app.add_middleware(
    CORSMiddleware,
    allow_origins=izinli_adresler(),
    allow_methods=["*"],
    allow_headers=["*"],
)
# Girişsiz açık uç: yalnızca sağlık denetimi.
acik = APIRouter(prefix="/api")
# Diğer uçlar: yolda {ogrenci_id} ya da ?ogrenci= varsa token'daki öğrenciyle aynı olmalı.
api = APIRouter(prefix="/api", dependencies=[Depends(yol_yetkisi)])


def _ogrenci(ogrenci_id):
    if ogrenci_id not in state.SINIF:
        raise HTTPException(404, f"Öğrenci bulunamadı: {ogrenci_id}")
    return state.SINIF[ogrenci_id]


def _ozet(o):
    return {
        **o,
        "aciklar": sorted(engine.gaps(o["skorlar"])),
        "gucluler": sorted(engine.strengths(o["skorlar"])),
    }


@acik.get("/saglik")
def saglik():
    """Arayüzün sunucuya bağlantıyı denetlediği uç."""
    return {
        "durum": "çalışıyor",
        "surum": "kopruacik-mvp",
        "llm": bool(ai.os.environ.get("LLM_API_KEY", "").strip()),
    }


@api.get("/topic")
def topic():
    """Konu, adımlar ve teşhis soruları (doğru cevaplar gizli)."""
    sorular = [{k: v for k, v in q.items() if k != "dogru"} for q in state.KONU["sorular"]]
    return {**state.KONU, "sorular": sorular}


def _akran_ozeti(o):
    """Öğrencinin gördüğü arkadaş: ad, güçlü adımlar ve iletişim tercihi.

    Kimsenin açığı, skoru ya da kademeli program bilgisi arkadaşlarına gönderilmez.
    """
    return {
        "id": o["id"],
        "ad": o["ad"],
        "skorlar": {},
        "aciklar": [],
        "gucluler": sorted(engine.strengths(o["skorlar"])),
        "tercih_profili": o["tercih_profili"],
        "kademeli_program": {"aktif": False, "asama": 3, "tanidik_akranlar": []},
        "katilim": {"tamamlanan_oturum": 0, "mola": 0, "erken_ayrilma": 0, "hazirim": False},
    }


@api.get("/class")
def sinif(k: Kullanici):
    """Sınıftaki profiller.

    Öğretmen her şeyi görür; öğrenci arkadaşlarının yalnızca güçlü adımlarını görür.
    """
    tam = ogretmen_mi(k)
    return {
        "konu": state.KONU["ad"],
        "adimlar": state.KONU["adimlar"],
        "ogrenciler": [
            _ozet(o) if tam or o["id"] == k["ogrenci_id"] else _akran_ozeti(o)
            for o in state.SINIF.values()
        ],
    }


@api.get("/students/{ogrenci_id}")
def ogrenci(ogrenci_id: str):
    return _ozet(_ogrenci(ogrenci_id))


@api.put("/students/{ogrenci_id}/preferences")
def tercih_kaydet(ogrenci_id: str, body: TercihProfili):
    _ogrenci(ogrenci_id)
    return tercihler.kaydet(ogrenci_id, body.model_dump())


@api.post("/diagnose")
def diagnose(body: DiagnoseIn, *, k: Kullanici):
    if body.ogrenci_id:
        ogrenci_izni(k, body.ogrenci_id)
    elif not ogretmen_mi(k):
        raise HTTPException(403, "Yeni öğrenciyi öğretmen ekler.")
    gecersiz = set(body.cevaplar) - {q["id"] for q in state.KONU["sorular"]}
    if gecersiz:
        raise HTTPException(400, f"Bilinmeyen soru: {sorted(gecersiz)}")
    skorlar = engine.diagnose(state.KONU["sorular"], body.cevaplar)
    if body.ogrenci_id:
        o = _ogrenci(body.ogrenci_id)
    else:
        if not body.ad:
            raise HTTPException(400, "ogrenci_id ya da ad gerekli")
        yeni_id = f"P{len(state.SINIF) + 1}"
        o = state.SINIF[yeni_id] = {
            "id": yeni_id,
            "ad": body.ad,
            "skorlar": {},
            "tercih_profili": TercihProfili().model_dump(),
            "kademeli_program": {"aktif": False, "asama": 3, "tanidik_akranlar": []},
            "katilim": {"tamamlanan_oturum": 0, "mola": 0, "erken_ayrilma": 0, "hazirim": False},
        }
    o["skorlar"] = skorlar
    return _ozet(o)


@api.post("/match")
def match(body: MatchIn | None = None, *, k: Kullanici):
    """ogrenci_id yoksa sınıfı bire bir eşleştirir (öğretmen); varsa o öğrencinin olası çiftleri."""
    body = body or MatchIn()
    if not body.ogrenci_id:
        ogretmen_gerekli(k)
    if body.ogrenci_id:
        ogrenci_izni(k, body.ogrenci_id)
        _ogrenci(body.ogrenci_id)
        return {
            "ciftler": eslesme.ciftler(body.ogrenci_id),
            "eslesmeyen": [],
        }
    return eslesme.sinif()


@api.put("/students/{ogrenci_id}/ready")
def hazirim(ogrenci_id: str, body: HazirimIn):
    """Öğrencinin "Hazırım" düğmesi (aşama geçişi önerisinin şartlarından biri)."""
    _ogrenci(ogrenci_id)
    return tercihler.hazirim_ayarla(ogrenci_id, body.hazirim)


# ---------- Oturumlar (ısınma ve uzman istasyonu) ----------


def _katilimci_izni(k, ogrenciler):
    if not ogretmen_mi(k) and k["ogrenci_id"] not in ogrenciler:
        raise HTTPException(403, "Bu oturum başka bir ikilinin.")


def _oturum(oturum_id):
    if oturum_id not in state.OTURUMLAR:
        raise HTTPException(404, f"Oturum bulunamadı: {oturum_id}")
    return state.OTURUMLAR[oturum_id]


@api.post("/sessions")
def oturum_ac(body: OturumIn, *, k: Kullanici):
    """Bir ikili için oturum açar. Öğrenci yalnızca kendisinin bulunduğu ikiliyi açabilir.

    Tip boşsa: kademeli öğrenci aşama 1'deyse ısınma, değilse uzman istasyonu.
    """
    _katilimci_izni(k, (body.ogrenci_a, body.ogrenci_b))
    _ogrenci(body.ogrenci_a), _ogrenci(body.ogrenci_b)
    try:
        o = oturum.olustur(body.ogrenci_a, body.ogrenci_b, body.tip)
    except oturum.HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    return oturum.gorunum(o)


@api.get("/sessions/{oturum_id}")
def oturum_durumu(oturum_id: str, ogrenci: str | None = None, *, k: Kullanici):
    """Arayüz bunu saniyede bir yoklar. ogrenci verilirse yalnızca o öğrencinin ipuçları eklenir.

    Öğrenci token'ıyla her zaman token'daki öğrencinin görünümü döner.
    """
    o = _oturum(oturum_id)
    _katilimci_izni(k, o["ogrenciler"])
    return oturum.ogrenci_gorunumu(o, ogrenci if ogretmen_mi(k) else k["ogrenci_id"])


@api.post("/sessions/{oturum_id}")
def oturum_hamle(oturum_id: str, body: HamleIn, *, k: Kullanici):
    ogrenci_izni(k, body.ogrenci)
    o = _oturum(oturum_id)
    try:
        ek = oturum.hamle(o, body.ogrenci, body.tur, body.deger)
    except oturum.HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    yonetici.oturuma_yayinla(o)  # canlı bağlantılara kendi görünümleri gider
    g = oturum.gorunum(o)
    g.pop("ipuclari", None)
    return {**g, **ek}


@api.post("/bridge-card")
def kopru_karti(body: KartIn, *, k: Kullanici):
    """LLM'den diyalog kartı ve ortak görev.

    8 sn'de geçerli yanıt yoksa yedek kart. kaynak: llm | yedek.
    """
    _katilimci_izni(k, (body.ogrenci_a, body.ogrenci_b))
    A, B = _ogrenci(body.ogrenci_a), _ogrenci(body.ogrenci_b)
    _, a_og, b_og = engine.cift_skoru(A, B)
    odak = eslesme.odak(A["id"], B["id"])
    if not odak:
        raise HTTPException(409, "Bu ikili için öğretilecek adım yok")
    anl = state.SINIF[odak["anlatan"]]
    kart, kaynak = ai.kopru_karti(
        {
            "anlatan": odak["anlatan"],
            "ogrenen": odak["ogrenen"],
            "adim": odak["adim"],
            "adim_adi": state.ADIM_ADLARI[odak["adim"]],
            "ilgi_alani": anl["tercih_profili"]["ilgi_alani"],
            "iletisim": anl["tercih_profili"]["iletisim"],
            "sade_mod": anl["tercih_profili"]["sade_mod"],
        }
    )
    return {"odak": odak, "kart": kart, "kaynak": kaynak}


# ---------- Öğretmen paneli ----------


@api.get("/teacher/overview", dependencies=[Depends(ogretmen_gerekli)])
def ogretmen_ozeti():
    return ogretmen.ozet()


@api.post("/teacher/suggestions/{oneri_id}", dependencies=[Depends(ogretmen_gerekli)])
def oneri_karari(oneri_id: str, body: KararIn):
    try:
        sonuc = ogretmen.karar_ver(oneri_id, body.karar, body.gerekce, body.yeni_arkadas)
    except oturum.HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    if not sonuc:
        raise HTTPException(404, "Öneri bulunamadı ya da zaten karar verildi")
    return sonuc


@api.post("/reset")
def reset(k: Ogretmen):
    """Demo öncesi sınıfı başlangıç durumuna döndürür. Bütün token'lar silinir.

    İsteği yapan öğretmen giriş yapmışsa ona yeni bir token verilir; ekranı kapanmaz.
    """
    state.reset()
    if k.get("token"):
        return {"ok": True, "token": oturumlar.olustur("ogretmen")}
    return {"ok": True}


app.include_router(acik)
app.include_router(api)
app.include_router(kimlik_router)
app.include_router(canli_router)
app.include_router(canli_ws_router)


class SpaDosyalari(StaticFiles):
    """Derlenmiş arayüz: bilinmeyen yol index.html'e düşer (#giris, #oyna gibi sayfalar için)."""

    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as e:
            yol = path.replace("\\", "/")
            if e.status_code != 404 or yol.split("/")[0] in ("api", "ws"):
                raise
            return await super().get_response("index.html", scope)


def arayuzu_bagla(uygulama, klasor):
    """frontend/dist varsa / altında sunar: npm run build sonrası her şey tek porttan (8000)."""
    klasor = Path(klasor)
    if (klasor / "index.html").exists():
        uygulama.mount("/", SpaDosyalari(directory=klasor, html=True), name="arayuz")
        return True
    return False


app.include_router(birlikte_oyna_router)
app.include_router(ogretmen_paneli_router)
app.include_router(hazirlik_router)

# Arayüz en sonda bağlanır: önceki bütün API ve WS yolları önceliklidir.
arayuzu_bagla(
    app,
    os.environ.get("ARAYUZ_KLASORU") or Path(__file__).resolve().parents[1] / "frontend" / "dist",
)
