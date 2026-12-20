# Render'a yükleme (v3)

Depodaki `render.yaml` iki servisi birlikte kurar:

| Servis | Tür | Klasör |
|---|---|---|
| `kopruacik-api` | Web Service (Python) | `backend-v3/` |
| `kopruacik-web` | Static Site | `frontend-v3/` |

## Adımlar
1. https://dashboard.render.com → **New** → **Blueprint**.
2. GitHub'dan `akran-eslestirici` deposunu, dal olarak `frontend-ve-backend-v3`'ü seç.
3. Render `VITE_API_URL` değerini sorar. Şunu yaz:
   `https://kopruacik-api.onrender.com/api`
   (Ad doluysa Render farklı bir adres verir; o zaman API servisinin sayfasındaki adresi
   alıp sonuna `/api` ekle, Static Site'ın Environment sekmesinde güncelle ve
   **Manual Deploy → Clear build cache & deploy** yap. Vite bu değeri build sırasında okur.)
4. **Apply**. İlk kurulum birkaç dakika sürer.
5. Kontrol: `https://kopruacik-api.onrender.com/api/health` → `{"ok":true}`,
   sonra Static Site adresini aç.

## Bilmekte fayda var
- Ücretsiz planda API 15 dakika boşta kalınca uyur; ilk istek ~30-50 sn sürebilir.
  Sunumdan önce health adresini bir kez açın.
- Supabase ayarlı değilse durum bellekte tutulur; servis uyuyup kalkınca demo verisi baştan yüklenir.
  Canlı veri için [docs/supabase.md](supabase.md).
- CORS backend'de tüm adreslere açık, ek ayar gerekmez.
- Elle kurmak istersen: Web Service için Root Directory `backend-v3`, Build
  `pip install -r requirements.txt`, Start `uvicorn main:app --host 0.0.0.0 --port $PORT`.
  Static Site için Root Directory `frontend-v3`, Build `npm ci && npm run build`,
  Publish `dist`, Redirects/Rewrites: `/*` → `/index.html` (Rewrite), ortam değişkeni `VITE_API_URL`.
