"""İçerik dosyalarının biçimini denetler. CI her PR'da çalıştırır.

Kontroller: adım grafiğindeki ön koşullar tanımlı ve sıralı mı; her soru
tanımlı bir adıma mı ait; her soruda tam bir doğru seçenek var mı; her yanlış
seçeneğin hata türü var mı.

Hazırlık köşesi (backend/data, yalnızca standart kütüphane): ısınma oyunlarında
"eleyenler" her yanlış seçeneği kapsıyor ve var olan bir ipucunu gösteriyor mu;
uygulama turu, sohbet kalıpları ve yedek provalarda zorunlu alanlar var mı; her
durumda en az bir "işe yarar" seçenek var mı; yasak ya da yargılayıcı ifade var mı.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[1] / "icerik"
VERI = Path(__file__).resolve().parents[1] / "backend" / "data"

# backend/ai.py'deki YASAK_IFADELER ve YARGI_IFADELERI ile aynı olmalı (test denetler).
YASAK = ("otizm", "otistik", "engelli", "hastalık", "özel gereksinim", "tanılı")
YARGI = (r"\bpuan", r"\bnot\b", r"başarısız", r"\bkötü", r"yanlış anlatmışsın")
TUR_HEDEFLERI = {"ileri", "sira", "hazir_cumle", "emoji", "mola", "devam", "bitir"}
ADIMLAR = ("M1", "M2", "M3", "M4")


def denetle() -> list[str]:
    import yaml

    hatalar: list[str] = []
    grafik = yaml.safe_load((KOK / "adim_grafigi.yaml").read_text(encoding="utf-8"))
    gorulen: set[str] = set()
    for adim in grafik["adimlar"]:
        for on in adim.get("on_kosullar", []):
            if on not in gorulen:
                hatalar.append(f"adim_grafigi: '{adim['id']}' önce gelmeyen '{on}' adımına bağlı")
        gorulen.add(adim["id"])

    for dosya in sorted((KOK / "sorular").glob("*.yaml")):
        for soru in yaml.safe_load(dosya.read_text(encoding="utf-8"))["sorular"]:
            yer = f"{dosya.name}:{soru.get('id')}"
            if soru.get("adim") not in gorulen:
                hatalar.append(f"{yer}: tanımsız adım '{soru.get('adim')}'")
            if soru.get("set") not in {"on_test", "son_test"}:
                hatalar.append(f"{yer}: set on_test veya son_test olmalı")
            secenekler = soru.get("secenekler", [])
            if sum(1 for s in secenekler if s.get("dogru")) != 1:
                hatalar.append(f"{yer}: tam olarak bir doğru seçenek olmalı")
            for s in secenekler:
                if not s.get("dogru") and not s.get("hata_turu"):
                    hatalar.append(f"{yer}: '{s.get('metin')}' seçeneğinin hata_turu yok")
    return hatalar


def _oku(ad):
    return json.loads((VERI / ad).read_text(encoding="utf-8"))


def _dil(yer, metin) -> list[str]:
    kucuk = metin.lower()
    hatalar = [f"{yer}: yasak ifade '{x}'" for x in YASAK if x in kucuk]
    hatalar += [f"{yer}: yargılayıcı ifade '{x}'" for x in YARGI if re.search(x, kucuk)]
    return hatalar


def denetle_hazirlik() -> list[str]:
    hatalar: list[str] = []

    for g in _oku("isinma_oyunlari.json"):
        yer = f"isinma_oyunlari:{g.get('id')}"
        ipucu_idleri = {i["id"] for i in g["ipuclari_a"] + g["ipuclari_b"]}
        yanlislar = {str(i) for i in range(len(g["secenekler"])) if i != g["dogru"]}
        eleyenler = g.get("eleyenler", {})
        if set(eleyenler) != yanlislar:
            hatalar.append(f"{yer}: eleyenler her yanlış seçeneği tam olarak kapsamalı")
        for secenek, ipucu in eleyenler.items():
            if ipucu not in ipucu_idleri:
                hatalar.append(f"{yer}: {secenek}. seçeneği eleyen '{ipucu}' ipucu yok")

    for adim in _oku("hazirlik_turu.json"):
        yer = f"hazirlik_turu:{adim.get('id')}"
        if not all(adim.get(a) for a in ("id", "baslik", "metin", "hedef")):
            hatalar.append(f"{yer}: id, baslik, metin ve hedef zorunlu")
        if adim.get("hedef") not in TUR_HEDEFLERI:
            hatalar.append(f"{yer}: hedef şunlardan biri olmalı: {sorted(TUR_HEDEFLERI)}")
        hatalar += _dil(yer, json.dumps(adim, ensure_ascii=False))

    for d in _oku("sohbet_kaliplari.json"):
        yer = f"sohbet_kaliplari:{d.get('id')}"
        if not all(d.get(a) for a in ("id", "durum", "soru")):
            hatalar.append(f"{yer}: id, durum ve soru zorunlu")
        secenekler = d.get("secenekler", [])
        if not 3 <= len(secenekler) <= 4:
            hatalar.append(f"{yer}: 3-4 seçenek olmalı")
        if not any(s.get("ise_yarar") for s in secenekler):
            hatalar.append(f"{yer}: en az bir seçenek işe yarar olmalı")
        for s in secenekler:
            if not (s.get("metin") and s.get("aciklama")) or "ise_yarar" not in s:
                hatalar.append(f"{yer}: her seçenekte metin, ise_yarar ve aciklama olmalı")
        hatalar += _dil(yer, json.dumps(d, ensure_ascii=False))

    yp = _oku("yedek_provalar.json")
    if not yp.get("kisa_ipucu"):
        hatalar.append("yedek_provalar: kisa_ipucu zorunlu")
    for adim in ADIMLAR:
        liste = yp.get("adimlar", {}).get(adim, [])
        if len(liste) != 3:
            hatalar.append(f"yedek_provalar:{adim}: 3 geri bildirim olmalı")
        for i, k in enumerate(liste):
            yer = f"yedek_provalar:{adim}:{i}"
            if not 0 < len(k.get("geri_bildirim", "")) <= 220:
                hatalar.append(f"{yer}: geri_bildirim 1-220 karakter olmalı")
            if not 0 < len(k.get("arkadasin_sorusu", "")) <= 120:
                hatalar.append(f"{yer}: arkadasin_sorusu 1-120 karakter olmalı")
    hatalar += _dil("yedek_provalar", json.dumps(yp, ensure_ascii=False))
    return hatalar


if __name__ == "__main__":
    bulunan = denetle() + denetle_hazirlik()
    for h in bulunan:
        print("HATA:", h)
    print("İçerik denetimi:", "başarısız" if bulunan else "geçti")
    sys.exit(1 if bulunan else 0)
