# KöprüAçık frontend

React 18 + Vite. Tasarım dosyalarındaki (kopruacik-web-v3.html, paneller.html) ekranların çalışan hâli; veriyi FastAPI backend'inden (`backend-v3/`) alır.

## Çalıştırma

Önce backend'i aç (ayrı terminal):

```
cd backend-v3
uvicorn main:app --reload --port 8001        # http://127.0.0.1:8001
```

Sonra frontend:

```
cd frontend-v3
npm install
npm run dev                      # http://localhost:5174
```

Backend başka bir adresteyse `.env.example` dosyasını `.env` olarak kopyala ve `VITE_API_URL` değerini değiştir.
Yayın için `npm run build`; çıktı `dist/` klasöründe.

## Ekranlar

| Tasarım | Yol | Kullandığı uçlar |
|---|---|---|
| 01 Ana sayfa | `/` | yok (tanıtım) |
| 00 Giriş seçimi | `/giris` | `GET /class` |
| 02 Çocuk alanı (02b sade mod düzeni dahil) | `/cocuk/:id` | `/students/:id`, `/warmup/:id/today`, `/teacher/overview`, `/warmup/checkin` |
| 04 Özel öğrenci paneli · Isınma | `/ozel/:id` | `today`, `roadmap`, `checkin`, `rehearsal`, `ready`, `stage`, `POST /sessions` |
| 05 Isınma oyunu + Kesir istasyonu | `/oturum/:oturumId/:ogrenciId` | `GET/POST /sessions/:id` (saniyede bir yoklar) |
| 06 Öğrenci paneli · Çalışma | `/ogrenci/:id` | `POST /match`, `POST /bridge-card`, `/warmup/peer-guide` |
| Teşhis | `/teshis/:id` | `GET /topic`, `POST /diagnose` |
| 03 Öğretmenler ve Aileler | `/ogretmenler` | `GET /teacher/overview` |
| Öğretmen paneli + 07 Sınıfa açılma (onay) | `/ogretmen/panel` | `overview`, `suggestions`, `match`, `match/rules`, `familiar-peers`, `reset` |
| Sade mod · Neler değişir | `/sade-mod` | `PUT /students/:id/preferences` |

Her çocuk ekranının üstünde Sesli oku (tarayıcının Türkçe sesiyle okur), Sade mod (öğrencinin tercih profiline kaydedilir) ve Mola (onay sormaz; oturumdaysa arkadaşın ekranında "Arkadaşın kısa bir mola verdi" görünür) aynı yerde durur.

## Demo akışı (5 dakika)

1. `/ogretmen/panel` → **Demoyu sıfırla**.
2. `/giris` → Özel öğrenci girişi → **Deniz**. Duygu seç, prova yaz, **Hazırım**.
3. Oyun ekranının altındaki **"Ada olarak aç"** bağlantısı ikinci sekmede Ada'nın ekranını açar. İpuçlarını sırayla paylaşın, **Çınar İstasyonu**'nu seçin.
4. Öğretmen panelinde "Deniz Aşama 2'ye geçmeye hazır olabilir" önerisi çıkar → **Onayla**.
5. Deniz'in paneline dön: "Yeni bir aşama açıldı" bandı. **Hazırım** → bu kez Kesir İstasyonu. Deniz anlatır, Ada'nın sekmesinde anlama kontrolü → **2/5**. Köprüye taş eklenir, Ada M3 0.40 → 0.65, sınıf köprüsü 8/8.

## Klasörler

```
src/
├── api.js            # backend'e giden tüm istekler + ikilinin ortak oturumunu bulma
├── Ayarlar.jsx       # sade mod, sesli oku, mola, aktif öğrenci (context)
├── yardimci.js       # useVeri (yükle/yokla), skor eşikleri, adım adları
├── stiller.css       # renkler, kartlar, sade mod kuralları (body.sade)
├── bilesenler/       # üst çubuk, mola katmanı, simgeler, avatar, ısı haritası
└── sayfalar/         # her ekran bir dosya
```

## Notlar

- Backend'de "bir öğrencinin açık oturumları" ucu yok. İki panel aynı tarayıcıda açılınca aynı oturuma katılsın diye ikilinin son oturum kimliği `localStorage`'da tutulur. Farklı cihazlarda oynatmak için oyun ekranındaki arkadaş bağlantısını paylaşmak yeterli.
- "Yapay zekâ ile prova" sayacı da tarayıcıda tutulur; backend'in aşama geçişi kuralı (3 oturum, en fazla 1 mola, "Hazırım") panelde aynen gösterilir.
- Ana sayfadaki öğretmen görüşü tasarımda olduğu gibi yer tutucu bırakıldı.
- Kırmızı renk kullanılmaz; yanlış cevap sakin bir bilgi kutusu ve yeni ipucuyla gösterilir.
