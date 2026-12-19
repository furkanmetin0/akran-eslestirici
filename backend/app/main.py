"""Yönlendirme: eski komutla başlatılsa da yeni API çalışır.

`uvicorn app.main:app --reload` ve `uvicorn main:app --reload` aynı uygulamayı başlatır.
İlk iskeletin API'si app/eski_iskelet.py dosyasında duruyor.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from main import app  # noqa: E402, F401
