"""KöprüAçık API.  Çalıştır: uvicorn main:app --reload  ->  http://127.0.0.1:8000/docs"""

from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

import ai
import engine
import ogretmen
import oturum
import state
from birlikte_oyna import eslesme, tercihler
from birlikte_oyna.router import router as birlikte_oyna_router
from hazirlik.router import router as hazirlik_router
from models import DiagnoseIn, HamleIn, HazirimIn, KararIn, KartIn, MatchIn, OturumIn, TercihProfili
from ogretmen_paneli.router import router as ogretmen_paneli_router

app = FastAPI(title="KöprüAçık Backend")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
api = APIRouter(prefix="/api")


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


@api.get("/saglik")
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


@api.get("/class")
def sinif():
    """Sınıftaki tüm profiller, skorlar, açık/güçlü adımlar, aşamalar."""
    return {
        "konu": state.KONU["ad"],
        "adimlar": state.KONU["adimlar"],
        "ogrenciler": [_ozet(o) for o in state.SINIF.values()],
    }


@api.get("/students/{ogrenci_id}")
def ogrenci(ogrenci_id: str):
    return _ozet(_ogrenci(ogrenci_id))


@api.put("/students/{ogrenci_id}/preferences")
def tercih_kaydet(ogrenci_id: str, body: TercihProfili):
    _ogrenci(ogrenci_id)
    return tercihler.kaydet(ogrenci_id, body.model_dump())


@api.post("/diagnose")
def diagnose(body: DiagnoseIn):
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
def match(body: MatchIn | None = None):
    """ogrenci_id yoksa sınıfı bire bir eşleştirir; varsa o öğrencinin olası çiftlerini sıralar."""
    body = body or MatchIn()
    if body.ogrenci_id:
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


def _oturum(oturum_id):
    if oturum_id not in state.OTURUMLAR:
        raise HTTPException(404, f"Oturum bulunamadı: {oturum_id}")
    return state.OTURUMLAR[oturum_id]


@api.post("/sessions")
def oturum_ac(body: OturumIn):
    """Bir ikili için oturum açar.

    Tip boşsa: kademeli öğrenci aşama 1'deyse ısınma, değilse uzman istasyonu.
    """
    _ogrenci(body.ogrenci_a), _ogrenci(body.ogrenci_b)
    try:
        o = oturum.olustur(body.ogrenci_a, body.ogrenci_b, body.tip)
    except oturum.HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    return oturum.gorunum(o)


@api.get("/sessions/{oturum_id}")
def oturum_durumu(oturum_id: str, ogrenci: str | None = None):
    """Arayüz bunu saniyede bir yoklar. ogrenci verilirse yalnızca o öğrencinin ipuçları eklenir."""
    return oturum.ogrenci_gorunumu(_oturum(oturum_id), ogrenci)


@api.post("/sessions/{oturum_id}")
def oturum_hamle(oturum_id: str, body: HamleIn):
    o = _oturum(oturum_id)
    try:
        ek = oturum.hamle(o, body.ogrenci, body.tur, body.deger)
    except oturum.HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    g = oturum.gorunum(o)
    g.pop("ipuclari", None)
    return {**g, **ek}


@api.post("/bridge-card")
def kopru_karti(body: KartIn):
    """LLM'den diyalog kartı ve ortak görev.

    8 sn'de geçerli yanıt yoksa yedek kart. kaynak: llm | yedek.
    """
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


@api.get("/teacher/overview")
def ogretmen_ozeti():
    return ogretmen.ozet()


@api.post("/teacher/suggestions/{oneri_id}")
def oneri_karari(oneri_id: str, body: KararIn):
    try:
        sonuc = ogretmen.karar_ver(oneri_id, body.karar, body.gerekce, body.yeni_arkadas)
    except oturum.HamleHatasi as e:
        raise HTTPException(409, str(e)) from e
    if not sonuc:
        raise HTTPException(404, "Öneri bulunamadı ya da zaten karar verildi")
    return sonuc


@api.post("/reset")
def reset():
    """Demo öncesi sınıfı başlangıç durumuna döndürür."""
    state.reset()
    return {"ok": True}


app.include_router(api)
app.include_router(birlikte_oyna_router)
app.include_router(ogretmen_paneli_router)
app.include_router(hazirlik_router)
