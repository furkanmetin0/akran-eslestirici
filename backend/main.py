"""KöprüAçık API.  Çalıştır: uvicorn main:app --reload  ->  http://127.0.0.1:8000/docs"""

from app import create_app

app = create_app()
