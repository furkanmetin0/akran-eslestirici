"""Supabase (Postgres) ile kalıcı veri.

Ortam değişkenleri SUPABASE_URL ve SUPABASE_SECRET_KEY tanımlıysa öğrenciler ve sınıf
köprüsü Supabase'deki tablolardan yüklenir, her değişiklikten sonra geri yazılır.
Tanımlı değilse hiçbir şey değişmez: durum yalnızca bellekte tutulur (demo ve testler).

Anahtar yalnızca sunucuda durur (Render ortam değişkeni ya da .env); repoya girmez.
Tablolar RLS ile kapalıdır, tarayıcı veritabanına doğrudan erişmez; her şey bu API'den geçer.
Tabloların kurulumu: backend-v3/supabase/sema.sql, adım adım anlatım: docs/supabase.md
"""

import json
import logging
import os
import threading

import httpx

from app.cekirdek import durum

log = logging.getLogger("akranet.veritabani")

OGRENCI_ALANLARI = ("ad", "skorlar", "tercih_profili", "kademeli_program", "katilim")

_istemci: httpx.Client | None = None
_kilit = threading.Lock()
# Supabase'e en son yazılan hâl: yalnızca değişen satırları göndermek için.
_son_ogrenciler: dict[str, str] = {}
_son_kopru: str | None = None


def _ayar():
    url = os.environ.get("SUPABASE_URL", "").strip().rstrip("/")
    anahtar = (
        os.environ.get("SUPABASE_SECRET_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or ""
    ).strip()
    return url, anahtar


def aktif() -> bool:
    return _istemci is not None


def baglan(istemci: httpx.Client | None = None) -> bool:
    """Ayar varsa istemciyi kurar. Testler sahte bir istemci verebilir."""
    global _istemci
    if istemci is not None:
        _istemci = istemci
        return True
    url, anahtar = _ayar()
    if not (url and anahtar):
        _istemci = None
        return False
    basliklar = {"apikey": anahtar, "Content-Type": "application/json"}
    # Eski "service_role" anahtarı bir JWT'dir ve Authorization'da da gider.
    # Yeni "sb_secret_..." anahtarları yalnızca apikey başlığında gönderilir.
    if not anahtar.startswith("sb_"):
        basliklar["Authorization"] = f"Bearer {anahtar}"
    _istemci = httpx.Client(base_url=f"{url}/rest/v1", headers=basliklar, timeout=8.0)
    return True


def kapat():
    global _istemci, _son_kopru
    _istemci = None
    _son_ogrenciler.clear()
    _son_kopru = None


def _iz(veri) -> str:
    return json.dumps(veri, sort_keys=True, ensure_ascii=False)


def _satir(o: dict) -> dict:
    return {
        "id": o["id"],
        **{k: o[k] for k in OGRENCI_ALANLARI},
        "ogretmen_ekledi": bool(o.get("ogretmen_ekledi")),
    }


def _kontrol(r: httpx.Response):
    if r.status_code >= 400:
        raise RuntimeError(f"Supabase {r.status_code}: {r.text[:300]}")
    return r


def _upsert(tablo: str, satirlar: list[dict]):
    if satirlar:
        _kontrol(
            _istemci.post(
                f"/{tablo}",
                json=satirlar,
                headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
            )
        )


def yukle():
    """Başlangıçta: Supabase'deki sınıfı belleğe alır. Tablo boşsa demo sınıfını yazar."""
    global _son_kopru
    with _kilit:
        satirlar = _kontrol(_istemci.get("/ogrenciler", params={"select": "*"})).json()
        if not satirlar:
            _upsert("ogrenciler", [_satir(o) for o in durum.SINIF.values()])
        else:
            durum.SINIF.clear()
            for s in sorted(satirlar, key=lambda s: _sira(s["id"])):
                o = {"id": s["id"], **{k: s[k] for k in OGRENCI_ALANLARI}}
                if s.get("ogretmen_ekledi"):
                    o["ogretmen_ekledi"] = True
                durum.SINIF[o["id"]] = o
        kopru = _kontrol(_istemci.get("/kopru", params={"select": "tas,hedef", "id": "eq.1"}))
        if kopru.json():
            durum.KOPRU.clear()
            durum.KOPRU.update(kopru.json()[0])
        else:
            _upsert("kopru", [{"id": 1, **durum.KOPRU}])
        _son_ogrenciler.clear()
        _son_ogrenciler.update({i: _iz(_satir(o)) for i, o in durum.SINIF.items()})
        _son_kopru = _iz(durum.KOPRU)
    log.info("Supabase'den %d öğrenci yüklendi", len(durum.SINIF))


def _sira(oid: str):
    return (0, int(oid[1:])) if oid[:1] == "P" and oid[1:].isdigit() else (1, oid)


def senkronla():
    """Bellekteki değişiklikleri Supabase'e yazar: değişen satırları ekler, silineni siler."""
    global _son_kopru
    if not aktif():
        return
    with _kilit:
        simdi = {i: _iz(_satir(o)) for i, o in durum.SINIF.items()}
        degisen = [json.loads(v) for i, v in simdi.items() if _son_ogrenciler.get(i) != v]
        silinen = [i for i in _son_ogrenciler if i not in simdi]
        _upsert("ogrenciler", degisen)
        if silinen:
            _kontrol(_istemci.delete("/ogrenciler", params={"id": f"in.({','.join(silinen)})"}))
        kopru = _iz(durum.KOPRU)
        if kopru != _son_kopru:
            _upsert("kopru", [{"id": 1, "tas": durum.KOPRU["tas"], "hedef": durum.KOPRU["hedef"]}])
        _son_ogrenciler.clear()
        _son_ogrenciler.update(simdi)
        _son_kopru = kopru
