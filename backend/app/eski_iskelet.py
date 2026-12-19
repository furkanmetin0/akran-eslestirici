"""İlk iskeletin API'si (BKT ve eski eşleştirme denemesi). Yeni API backend/main.py içinde."""

from __future__ import annotations

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.services.eslestirme import Yontem, eslestir

app = FastAPI(title="Akran Eşleştirici", version="0.0.1")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/saglik")
def saglik() -> dict:
    return {"durum": "calisiyor"}


class EslestirIstek(BaseModel):
    harita: dict[str, dict[str, float]]
    yontem: Yontem = Yontem.TAMAMLAYICI
    esik: float = 0.15


@app.post("/api/eslestir")
def eslestir_api(istek: EslestirIstek) -> dict:
    """Geliştirme için: hazır bir kavrayış haritasını eşleştirir."""
    sonuc = eslestir(istek.harita, istek.yontem, istek.esik)
    return {
        "eslesmeler": [e.__dict__ for e in sonuc.eslesmeler],
        "eslesmeyenler": sonuc.eslesmeyenler,
    }


class OturumBaglantilari:
    """Bir oturumdaki tüm telefonlara aynı anda mesaj göndermek için."""

    def __init__(self) -> None:
        self.oturumlar: dict[str, list[WebSocket]] = {}

    async def katil(self, kod: str, ws: WebSocket) -> None:
        await ws.accept()
        self.oturumlar.setdefault(kod, []).append(ws)

    def ayril(self, kod: str, ws: WebSocket) -> None:
        self.oturumlar.get(kod, []).remove(ws)

    async def yayinla(self, kod: str, mesaj: dict) -> None:
        for ws in self.oturumlar.get(kod, []):
            await ws.send_json(mesaj)


baglantilar = OturumBaglantilari()


@app.websocket("/ws/oturum/{kod}")
async def oturum_ws(ws: WebSocket, kod: str) -> None:
    await baglantilar.katil(kod, ws)
    try:
        while True:
            await baglantilar.yayinla(kod, await ws.receive_json())
    except WebSocketDisconnect:
        baglantilar.ayril(kod, ws)
