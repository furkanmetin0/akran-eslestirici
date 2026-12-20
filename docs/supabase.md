# Supabase ile canlı veri

Supabase bağlanınca öğrenciler (ad, adım skorları, tercihler, kademeli program, katılım sayıları)
ve sınıf köprüsü Postgres'te tutulur. Render'daki API uyuyup kalksa da, yeniden deploy edilse de
veri kaybolmaz; öğretmenin eklediği öğrenciler kalır.

Bağlanmazsa hiçbir şey bozulmaz: API eskisi gibi bellekte, demo sınıfıyla çalışır.
`GET /api/health` hangisinde olduğunu söyler: `"veritabani": "supabase"` ya da `"bellek"`.

## 1. Proje aç (bir kez)
1. https://supabase.com/dashboard → **New project**. Ad: `akranet`. Bölge: **Central EU (Frankfurt)**.
   Veritabanı şifresini bir yere not edin (bu kurulumda kullanılmıyor).
2. Proje açılınca sol menü **SQL Editor** → **New query**.
3. `backend-v3/supabase/sema.sql` dosyasının tamamını yapıştırın → **Run**. "Success" görmelisiniz.
   **Table Editor**'da `ogrenciler` ve `kopru` tabloları görünür (ilk başta boş).

## 2. İki değeri alın
- **Project URL**: **Project Settings → Data API** (ya da projenin ana sayfasındaki **Connect**):
  `https://xxxxxxxx.supabase.co`
- **Secret key**: **Project Settings → API Keys → Secret keys** → `sb_secret_...` (yoksa **Create new secret key**).
  Eski projelerde bunun yerine **Legacy API Keys** sekmesindeki `service_role` anahtarı da çalışır.

> Secret key tablolara tam erişim verir. Yalnızca sunucuya (Render ortam değişkeni ya da yerel `.env`)
> konur; frontend'e, `VITE_` ile başlayan bir değişkene, repoya ya da sohbete yazılmaz.
> Publishable/anon anahtar gerekmez: tarayıcı veritabanıyla değil, API ile konuşur.

## 3. Render'a girin
Render → `kopruacik-api` servisi → **Environment** → **Add Environment Variable**:

| Anahtar | Değer |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SECRET_KEY` | `sb_secret_...` |
| `OGRETMEN_PIN` | İsteğe bağlı, ör. 4 haneli bir sayı. Tanımlıysa öğrenci ekleme/silme bu PIN'i ister |

**Save Changes** → servis yeniden başlar. Kontrol:
`https://kopruacik-api.onrender.com/api/health` → `{"ok": true, "veritabani": "supabase"}`.

İlk açılışta tablo boşsa API demo sınıfını (7 öğrenci, köprüde 7 taş) Supabase'e yazar.
Table Editor'da `ogrenciler` tablosunda P1-P7'yi görmelisiniz.

## 4. Yerelde (isteğe bağlı)
`backend-v3/.env.example` dosyasını `backend-v3/.env` olarak kopyalayın, iki değeri doldurun,
`uvicorn main:app --reload --port 8001`. `.env` repoya girmez.
Yerel ve Render aynı Supabase projesine bağlanırsa aynı sınıfı görür.

## Nasıl çalışır
- Açılışta: `ogrenciler` ve `kopru` tabloları belleğe yüklenir.
- Veriyi değiştiren her istekten (POST/PUT/PATCH/DELETE) sonra yalnızca değişen satırlar yazılır.
  Supabase'e o an ulaşılamazsa istek yine çalışır; yazma bir sonraki istekte yeniden denenir.
- Açık oturumlar (Yarım harita, uzman istasyonu) ve öneri kararları kısa ömürlüdür, bellekte kalır.
- **Demoyu sıfırla**: demo sınıfı (P1-P7) ve köprü başa döner; öğretmenin eklediği öğrenciler kalır.
- Öğrenci silmek için Öğretmen paneli → **Sınıf listesi** → çöp kutusu. Tablodan elle de silinebilir;
  API'yi yeniden başlatınca (Render → Manual Deploy → Restart) yansır.

## Öğretmenin öğrenci eklemesi
Öğretmen paneli → **Sınıf listesi** → ad, ilgi alanı, iletişim biçimi, sade görünüm → **Ekle**.
Yalnızca ad (soyadı gerekmez) ve tercihler istenir; tanı, duygu ya da kişilik bilgisi sorulmaz ve tutulmaz.
Yeni öğrencinin adım skorları Kısa teşhis yapılana kadar 0,5'tir (ne açık ne güçlü).

API: `POST /api/teacher/students` `{"ad","ilgi_alani","iletisim","sade_mod"}`,
`PATCH /api/teacher/students/{id}` `{"ad"}`, `DELETE /api/teacher/students/{id}`.
`OGRETMEN_PIN` tanımlıysa bu üç uç `X-Ogretmen-Pin` başlığı ister.
