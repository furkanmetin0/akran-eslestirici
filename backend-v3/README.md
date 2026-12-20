# AkraNet backend (Kişi 1)

FastAPI. Sınıf `data/sinif.json`'dan belleğe yüklenir, `POST /api/reset` ile başa döner.
`SUPABASE_URL` ve `SUPABASE_SECRET_KEY` tanımlıysa öğrenciler ve köprü Supabase'de kalıcı tutulur ve
öğretmen panelden öğrenci ekleyip çıkarabilir: kurulum [docs/supabase.md](../docs/supabase.md), tablolar `supabase/sema.sql`.

## Kurulum
```
python -m venv .venv
.venv\Scripts\activate          # Windows   |   source .venv/bin/activate  (Mac/Linux)
pip install -r requirements.txt
python -m pytest -q             # 40 test geçmeli
uvicorn main:app --reload --port 8001       # http://127.0.0.1:8001/docs
```

## Mimari
Her modül kendi klasöründe: `sema.py` (giriş modelleri), iş mantığı, `router.py` (uçlar). `app/__init__.py` hepsini `/api` altında birleştirir. Uç listesi ve ekran eşlemesi: [API.md](API.md).

```
backend-v3/
├── main.py                 # uvicorn main:app
├── app/
│   ├── __init__.py         # create_app: router'ları birleştirir
│   ├── cekirdek/           # bellekteki durum, ortak yardımcılar, /health, /reset
│   ├── sinif/              # sınıf, öğrenci, tercih profili, teşhis
│   ├── eslestirme/         # AKRAN EŞLEŞTİRME: motor.py (saf Python) + /match, /match/rules, tanıdık akranlar
│   ├── isinma/             # ISINMA VE ALIŞTIRMA: aşamalar, yol haritası, Bugün ne olacak?, check-in, prova
│   ├── oturum/             # ortak oturumlar: Yarım harita ve uzman istasyonu
│   ├── yapay_zeka/         # gemini.py (bağlantı), kart.py (köprü kartı), ipucu.py, prova.py + yedekler
│   └── ogretmen/           # ısı haritası, kural tabanlı öneriler
├── data/                   # konu, sınıf, ısınma oyunları, yedek kartlar, prova ipuçları
└── tests/
```

Kurallar: modüller birbirinin router'ını değil yalnızca iş mantığını çağırır; durum yalnızca `app/cekirdek/durum.py` içinde tutulur; tanı, duygu ya da kişilik alanı hiçbir şemada yoktur.

## Yapay zekâ (Gemini)
Anahtar yalnızca sunucuda durur: Render'da **kopruacik-api > Environment** içine `GEMINI_API_KEY`,
yerelde `backend-v3/.env` dosyasına. Frontend'e ve repoya asla girmez. `GET /api/health` yanıtındaki
`yapay_zeka` alanı Gemini'nin açık olup olmadığını gösterir (anahtarın kendisini göstermez).

- **Köprü kartı** (`kart.py`): Gemini, ikilinin adımına ve ilgi alanına göre diyaloğu, ortak görevi ve
  akran ipucunu yazar. Puanlanan anlama kontrolü sorusu doğruluğu kontrol edilmiş yedek havuzdan gelir.
- **Adım adım ipucu** (`ipucu.py`): uzman istasyonunda yanlış cevapta ya da "Bir ipucu ver" ile,
  cevabı söylemeyen ve her seferinde biraz daha yol gösteren bir ipucu.
- Gemini'ye öğrenci adı ya da kimliği gitmez. Yanıtta tanı dili, cevabın kendisi ya da şemaya
  uymayan bir şey varsa, hata ya da zaman aşımı olursa yedek kart ve kurallı ipucu kullanılır.
- Ayarlar: `GEMINI_MODEL` (varsayılan `gemini-flash-latest`), `YZ_ZAMAN_ASIMI_SN` (kart, 10),
  `YZ_IPUCU_ZAMAN_ASIMI_SN` (ipucu, 8).

## Demo akışı (tests/test_demo.py ile aynı)
1. `GET /api/students/P7`: Deniz'in tercih profili (sade mod, yazılı, trenler)
2. `POST /api/sessions` P7+P1 → ısınma. İpuçları paylaşılır, doğru istasyon seçilir → `yeni_istasyon`
3. `GET /api/teacher/overview` → "Deniz Aşama 2'ye geçmeye hazır olabilir (3 oturuma dayanıyor)" → `POST .../suggestions/asama-P7` uygula
4. `POST /api/sessions` P7+P1 → uzman istasyonu, odak M3, anlatan Deniz. Açıklama, sıra geçer, Ada anlama kontrolü → `kopru_tasi`, Ada M3 0.40 → 0.65
5. `sinif_koprusu.tamamlandi` = true
