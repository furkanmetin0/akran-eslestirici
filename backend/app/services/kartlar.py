"""Görev kartları.

MVP'de kartlar `icerik/kartlar/` altında, hoca onaylı YAML dosyaları olarak durur.
Dil modeliyle kart üretimi (5. hafta) ayrı bir betik olarak eklenecek; canlı
oturumda yalnızca onaylı kartlar kullanılır.
"""

from __future__ import annotations

from pathlib import Path

import yaml

KART_KLASORU = Path(__file__).resolve().parents[3] / "icerik" / "kartlar"


def kart_bul(a_anlatir: str, b_anlatir: str, klasor: Path = KART_KLASORU) -> dict | None:
    """Adım çifti için onaylı kartı döndürür; yoksa None."""
    dosya = klasor / f"{a_anlatir}__{b_anlatir}.yaml"
    if not dosya.exists():
        return None
    kart = yaml.safe_load(dosya.read_text(encoding="utf-8"))
    return kart if kart.get("onayli") else None
