"""KöprüAçık backend uygulaması. Her modül kendi router'ını getirir; burada birleştirilir."""

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.cekirdek.router import router as sistem
from app.eslestirme.router import router as eslestirme
from app.isinma.router import router as isinma
from app.ogretmen.router import router as ogretmen
from app.oturum.router import router as oturum
from app.sinif.router import router as sinif
from app.yapay_zeka.router import router as yapay_zeka


def create_app() -> FastAPI:
    app = FastAPI(title="KöprüAçık Backend", version="0.3.0")
    app.add_middleware(
        CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
    )
    api = APIRouter(prefix="/api")
    for r in (sistem, sinif, eslestirme, isinma, oturum, yapay_zeka, ogretmen):
        api.include_router(r)
    app.include_router(api)
    return app
