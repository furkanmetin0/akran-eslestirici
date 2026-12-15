"""İçerik dosyalarının biçimini denetler. CI her PR'da çalıştırır.

Kontroller: adım grafiğindeki ön koşullar tanımlı ve sıralı mı; her soru
tanımlı bir adıma mı ait; her soruda tam bir doğru seçenek var mı; her yanlış
seçeneğin hata türü var mı.
"""

from __future__ import annotations

import sys
from pathlib import Path

import yaml

KOK = Path(__file__).resolve().parents[1] / "icerik"


def denetle() -> list[str]:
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


if __name__ == "__main__":
    bulunan = denetle()
    for h in bulunan:
        print("HATA:", h)
    print("İçerik denetimi:", "başarısız" if bulunan else "geçti")
    sys.exit(1 if bulunan else 0)
