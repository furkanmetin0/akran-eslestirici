"""AkraNet backend uygulaması. Her modül kendi router'ını getirir; burada birleştirilir."""

import logging
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware

from app.cekirdek import veritabani
from app.cekirdek.router import router as sistem
from app.eslestirme.router import router as eslestirme
from app.isinma.router import router as isinma
from app.ogretmen.router import router as ogretmen
from app.oturum.router import router as oturum
from app.sinif.router import router as sinif
from app.yapay_zeka.router import router as yapay_zeka

log = logging.getLogger("akranet")


@asynccontextmanager
async def _yasam(app: FastAPI):
    if veritabani.baglan():
        try:
            await run_in_threadpool(veritabani.yukle)
        except Exception as e:  # Supabase'e ulaşılamazsa demo sınıfıyla bellekte devam edilir
            log.exception("Supabase'den yüklenemedi; bellekte devam ediliyor")
            veritabani.baglanti_hatasi(e)
    yield


def create_app() -> FastAPI:
    app = FastAPI(title="AkraNet API", version="0.4.0", lifespan=_yasam)
    app.add_middleware(
        CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
    )

    @app.middleware("http")
    async def _kaydet(request: Request, call_next):
        """Veriyi değiştiren her istekten sonra değişen satırlar Supabase'e yazılır."""
        yanit = await call_next(request)
        if request.method in ("POST", "PUT", "PATCH", "DELETE") and veritabani.aktif():
            try:
                await run_in_threadpool(veritabani.senkronla)
            except Exception:  # bir sonraki istekte yeniden denenir
                log.exception("Supabase'e yazılamadı")
        return yanit

    api = APIRouter(prefix="/api")
    for r in (sistem, sinif, eslestirme, isinma, oturum, yapay_zeka, ogretmen):
        api.include_router(r)
    app.include_router(api)
    return app
