"""AkraNet API.  Çalıştır: uvicorn main:app --reload --port 8001  ->  http://127.0.0.1:8001/docs"""

import os
from pathlib import Path


def _env_yukle(yol: Path):
    """Yerelde .env varsa okur (SUPABASE_URL, SUPABASE_SECRET_KEY, OGRETMEN_PIN...).

    Ortamda zaten tanımlı olan değerin üzerine yazmaz. Render'da .env yoktur; değerler
    servisin Environment sekmesinden gelir. .env repoya girmez.
    """
    if not yol.is_file():
        return
    for satir in yol.read_text(encoding="utf-8").splitlines():
        satir = satir.strip()
        if satir and not satir.startswith("#") and "=" in satir:
            ad, deger = satir.split("=", 1)
            os.environ.setdefault(ad.strip(), deger.strip().strip("\"'"))


_env_yukle(Path(__file__).parent / ".env")

from app import create_app  # noqa: E402

app = create_app()
