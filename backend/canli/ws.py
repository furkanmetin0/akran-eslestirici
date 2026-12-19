"""WebSocket ucu: /ws/canli?token=...

Token kimlik paketindeki kuralla doğrulanır. Öğrenci bağlantısı kendi durumunu alır; öğretmen
bağlantısı yalnızca sınıfın bağlantı durumlarını alır. Mesaj tablosu canli/__init__.py'de.
"""

import asyncio
import contextlib
import json

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect

import state
from birlikte_oyna import oturum
from birlikte_oyna.ortak import HamleHatasi
from kimlik.bagimliliklar import kullanici_bul
from models import HamleIn

from . import durum, lobi, mesajlar, varlik
from .baglantilar import Baglanti, yonetici

router = APIRouter()

GOZCU_ARALIGI_SN = 0.5
HAMLELER = set(HamleIn.model_fields["tur"].annotation.__args__)


def _farklar(b):
    """Öğrencinin durumundan son gönderilenden farklı olanları mesaja çevirir."""
    if b.ogrenci_id is None:
        sinif = durum.sinif_durumu()
        if sinif != b.son.get("sinif"):
            b.son["sinif"] = sinif
            return [{"tip": "sinif", "ogrenciler": sinif}]
        return []

    ben = b.ogrenci_id
    s = durum.ogrenci_ozeti(ben)
    son, giden = b.son, []

    dur = {"varlik": s["varlik"], "metin": s["metin"]}
    if dur != son.get("durum"):
        giden.append({"tip": "durum", **dur})
        son["durum"] = dur

    davet = s["davet"]
    if davet != son.get("davet"):
        if davet:
            giden.append({"tip": "davet", "davet": davet})
        elif "davet" in son and son["davet"]:
            giden.append({"tip": "davet_kapandi", "metin": lobi.KAPANIS.pop(ben, None)})
        son["davet"] = davet
    elif not davet and s["kapanis"]:
        giden.append({"tip": "davet_kapandi", "metin": lobi.KAPANIS.pop(ben, None)})

    o = s["oturum"]
    o_json = json.dumps(o, sort_keys=True, ensure_ascii=False) if o else None
    if o_json != son.get("oturum"):
        onceki_sira = son.get("sira")
        if o:
            giden.append(
                {
                    "tip": "oturum",
                    "oturum": o,
                    "kaliplar": s["kaliplar"],
                    "yazi_izni": s["yazi_izni"],
                }
            )
            if not o["bitti"] and o["sira"] == ben and onceki_sira not in (None, ben):
                giden.append({"tip": "sira_sende"})
            son["sira"] = o["sira"]
        son["oturum"] = o_json

    arkadas = s["arkadas"]
    bagli = arkadas["bagli"] if arkadas else None
    anahtar = (arkadas["id"], bagli) if arkadas else None
    if anahtar != son.get("arkadas"):
        if arkadas:
            giden.append(
                {
                    "tip": "arkadas_baglanti",
                    "arkadas": arkadas,
                    "bagli": bagli,
                    "metin": None if bagli else durum.ARKADAS_BAGLI_DEGIL,
                }
            )
        son["arkadas"] = anahtar

    oturum_id = o["id"] if o else None
    gonderilen = son.get("mesaj_sayisi", (oturum_id, 0))
    sayi = gonderilen[1] if gonderilen[0] == oturum_id else 0
    for m in s["mesajlar"][sayi:]:
        giden.append({"tip": "mesaj", "oturum_id": oturum_id, "mesaj": m})
    son["mesaj_sayisi"] = (oturum_id, len(s["mesajlar"]))
    return giden


async def _gozcu(b):
    while True:
        with contextlib.suppress(asyncio.TimeoutError):
            await asyncio.wait_for(b.uyan.wait(), timeout=GOZCU_ARALIGI_SN)
        b.uyan.clear()
        durum.duraklatma_guncelle()
        for m in _farklar(b):
            await yonetici.gonder(b, m)


def isle(ogrenci, m):
    """İstemci mesajını uygular. Kendine gönderilecek ek mesajları döner."""
    tip = m.get("tip")
    if tip == "ping":
        return []
    if tip == "hazirim":
        lobi.hazirim(ogrenci)
    elif tip == "hazir_degilim":
        lobi.hazir_degilim(ogrenci)
    elif tip == "davet_yanit":
        lobi.davet_yanit(ogrenci, str(m.get("davet_id")), bool(m.get("kabul")))
    elif tip == "kod_olustur":
        return [{"tip": "kod", "kod": lobi.kod_olustur(ogrenci)}]
    elif tip == "koda_katil":
        if lobi.koda_katil(ogrenci, str(m.get("kod", ""))) is None:
            return [
                {
                    "tip": "durum",
                    "varlik": lobi.varlik_durumu(ogrenci),
                    "metin": "Kod alındı. Arkadaşının gelmesini bekliyoruz.",
                }
            ]
    elif tip == "hamle":
        o = state.OTURUMLAR.get(str(m.get("oturum_id")))
        if not o or ogrenci not in o["ogrenciler"]:
            raise HamleHatasi("Bu oturumda değilsin.")
        if m.get("tur") not in HAMLELER:
            raise HamleHatasi("Bu hamle yok.")
        oturum.hamle(o, ogrenci, m["tur"], m.get("deger"))
    elif tip == "mesaj":
        o = state.OTURUMLAR.get(str(m.get("oturum_id")))
        if not o:
            raise HamleHatasi("Bu oturumda değilsin.")
        mesajlar.gonder(o, ogrenci, m.get("tur"), m.get("deger"))
    else:
        raise HamleHatasi("Bu isteği anlayamadık.")
    return []


@router.websocket("/ws/canli")
async def canli(ws: WebSocket):
    try:
        k = kullanici_bul(ws.query_params.get("token"))
    except HTTPException:
        await ws.close(code=4401)
        return
    await ws.accept()
    ogrenci = k["ogrenci_id"] if k["rol"] == "ogrenci" else None
    b = Baglanti(ws, ogrenci)
    yonetici.baglan(b)
    if ogrenci:
        varlik.unut(ogrenci)  # WebSocket varken bağlılık soketten gelir
    yonetici.herkesi_durt()
    gozcu = asyncio.create_task(_gozcu(b))
    try:
        while True:
            m = await ws.receive_json()
            if not ogrenci or not isinstance(m, dict):
                continue
            try:
                for y in isle(ogrenci, m):
                    await yonetici.gonder(b, y)
            except HamleHatasi as e:
                await yonetici.gonder(b, {"tip": "hata", "metin": str(e)})
            yonetici.herkesi_durt()
    except (WebSocketDisconnect, RuntimeError, json.JSONDecodeError):
        pass
    finally:
        gozcu.cancel()
        yonetici.kop(b)
        durum.duraklatma_guncelle()
        yonetici.herkesi_durt()
