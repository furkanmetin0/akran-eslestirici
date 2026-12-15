# Akran Eşleştirici

Aynı konuyu farklı adımlarda kaçıran üniversite öğrencilerini bulur ve birbirinin eksiğini tamamlayan ikilileri 5 dakikalık karşılıklı anlatım görevleriyle eşleştirir. Her öğrenci bir adımda anlatıcı, başka bir adımda dinleyicidir.

## Nasıl çalışır?

1. Öğrenciler QR koduyla derse katılır ve adım etiketli kısa bir ön test çözer.
2. `kavrayis.py`, Bayes Bilgi İzleme (BKT) ile her öğrenci için adım düzeyinde kavrayış haritası çıkarır.
3. `eslestirme.py`, karşılıklı tamamlayıcılık puanını hesaplar ve sınıfı maksimum ağırlıklı eşleştirmeyle ikililere ayırır.
4. Her ikili hoca onaylı bir görev kartı alır, 5 dakika karşılıklı anlatım yapar, ardından son testi çözer.

## Kurulum

Gerekenler: Git, Docker Desktop, Python 3.11+, Node.js 22.

```bash
git clone https://github.com/furkanmetin0/akran-eslestirici.git
cd akran-eslestirici
cp .env.example .env
docker compose up --build
```

- Web arayüzü: http://localhost:5173
- API belgesi: http://localhost:8000/docs

### Docker olmadan

```bash
# Backend
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload

# Frontend (ayrı bir terminalde)
cd frontend
npm install
npm run dev
```

## Testler ve kontroller

```bash
cd backend && pytest && ruff check . && ruff format --check .
python scripts/icerik_kontrol.py          # repo kökünden
python ai/simulator/simulator.py          # eşleştirme yöntemlerini sentetik öğrencilerle karşılaştırır
cd frontend && npm run build
```

## Klasör yapısı

| Klasör | İçerik | Sorumlu |
| --- | --- | --- |
| `backend/app/services/` | Kavrayış modeli, eşleştirme, kartlar | B |
| `backend/app/` (diğer) | API, WebSocket, veritabanı | C |
| `frontend/` | Öğrenci ve hoca ekranları (React + Vite + TypeScript) | C |
| `ai/` | Simülatör, deney ve analiz not defterleri | B |
| `icerik/` | Adım grafiği, soru bankası, onaylı kartlar | A |
| `docs/` | Pilot protokolü, analiz planı, rıza formu | A |

## Çalışma kuralları

- `main` dalına doğrudan commit atılmaz. Her iş için dal açılır: `ozellik/...`, `duzeltme/...`, `icerik/...`.
- Her PR en az bir ekip arkadaşı tarafından onaylanır ve CI geçmeden birleştirilmez.
- `.env` dosyası ve öğrenci verisi **asla** repoya girmez.
- `kavrayis_guncelle` ve `eslestir` fonksiyonlarının imzası B ile C arasındaki sözleşmedir. Değişecekse önce ekipte konuşulur.

## Lisans

MIT. Ayrıntılar için `LICENSE` dosyasına bakın.
