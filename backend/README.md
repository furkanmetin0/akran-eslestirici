# KöprüAçık backend (Kişi 1)

FastAPI, veritabanı yok: sınıf `data/sinif.json`'dan belleğe yüklenir, `POST /api/reset` ile başa döner.

## Kurulum
```
python -m venv .venv
.venv\Scripts\activate          # Windows   |   source .venv/bin/activate  (Mac/Linux)
pip install -r requirements.txt
python -m pytest -q             # tüm testler geçmeli
uvicorn main:app --reload       # http://127.0.0.1:8000/docs
```

## Dosyalar
| Dosya | Ne işe yarar |
|---|---|
| `data/konu.json` | 5. sınıf Kesirler: M1–M4, 8 soru. Kişi 2 günceller |
| `data/sinif.json` | Demo sınıfı: Deniz (P7, kademeli, aşama 1, tanıdık akranlar P1 ve P3) ve 6 arkadaşı |
| `data/isinma_oyunlari.json` | Yarım harita oyunları: her dünyada (trenler, uzay, hayvanlar, blok dünyası) 2 oyun. Kişi 2 günceller |
| `data/ortak_gorevler.json` | Uzman istasyonu ortak görevleri: 4 adım × 4 dünya = 16 soru. Hazır kart kullanılınca görev öğrencinin dünyasından gelir |
| `data/hazirlik_turu.json`, `data/sohbet_kaliplari.json`, `data/yedek_provalar.json` | Hazırlık köşesi içeriği: uygulama turu, sohbet kalıpları, anlatma provası yedekleri |
| `data/yedek_kartlar.json` | LLM yanıt vermezse kullanılan köprü kartları (Deniz–Ada M3 + her adım için bir genel kart) |
| `engine.py` | Skor, açık/güçlü, tanıdık akran kuralı, anlatıcı bonusu, sınıf eşleştirmesi |
| `oturum.py` | Geriye uyum; oturum mantığı `birlikte_oyna/` paketinde |
| `ai.py` | Köprü kartı (`llm_kart`) ve anlatma provası (`prova_geri_bildirimi`): 8 sn zaman aşımı, Pydantic şeması, yasak ve yargı kelimeleri, yedek |
| `ogretmen.py` | Isı haritası, kural tabanlı öneriler (kararlar `birlikte_oyna/ogretmen_karari.py` dosyasında) |
| `state.py`, `models.py`, `main.py` | Bellekteki durum, giriş modelleri, API uçları |

## Öğretmen paneli paketi (`ogretmen_paneli/`)
| Dosya | Ne yapar |
|---|---|
| `ogrenci_karti.py` | Öğrenci kartı: adım skorları ve değişimi, katılım (mola, erken ayrılma, anlatıcılık), aşama çizelgesi ve geçmişi, tanıdık akran grubu, ikili geçmişi |
| `kademeli.py` | Kademeli programa alma ve çıkarma, tanıdık akran grubu (1-3 kişi), aşamayı ileri ya da geri alma; her değişiklik gerekçesiyle kayda geçer |
| `sinifa_acilma.py` | Aşama 2 → 3: öğrencinin "Sınıfa açılma" kartı (anlatma provası, tanıdık arkadaşla ısınma, ders köprüsü oturumu), ilk yeni arkadaş adayları (tanıdık grubun dışında, eşleştirme skoru pozitif, iki yönlü olan önce) ve öğretmenin seçimi |
| `router.py` | `GET /api/teacher/students/{id}`, `PUT .../program`, `PUT .../familiar`, `POST .../stage` |

Kademeli köprüyle ilgili diğer kurallar:
- **Dönüşüm** (`engine.py`): Aşama 1'de sıra, en uzun süredir birlikte çalışılmayan tanıdık akrandadır. Aşama 2'de son eşe 0,25 ceza verilir. Geçmiş `data/gecmis_oturumlar.json` ve köprü taşlarından gelir.
- **Öneri kuralları** (`ogretmen.py`): Aşama 0'dan 1'e geçiş (keşif tamam ve "hazırım") ile sık mola kuralı (son 3 oturumda mola + erken ayrılma > 2 ise uygulanınca önceki aşamaya döner).
- **Aşama 0 Keşif** (`birlikte_oyna/kesif.py`): eşleşme yok, dört karelik hikaye; `GET /api/play/discovery/{id}`, `POST .../complete`.
- **Bugünlük bitir**: `POST /api/sessions/{id}` için `tur: "ayril"`. Erken ayrılma sayılır, ceza yoktur.
- **Rol daveti**: `PUT /api/play/role/{id}` ile `{"dinlemek": true}`. İki yönlü eşleşmede anlatıcı bu tur önce dinler.
- **Teşekkür kartı** (`birlikte_oyna/tesekkur.py`): `POST /api/play/sessions/{id}/thanks` ile `{"ogrenci","secenek"}`.

## Giriş ve yetki paketi (`kimlik/`)
Gerçek hesap, e-posta ya da parola yok. Öğrenci girişi: sınıf kodu (`KOPRU5`) → listeden ad → resimli şifre
(9 resimden 3'ü sırayla). Demo şifreleri `data/giris.json`'da (hayali sınıf). Öğretmen girişi PIN ile.
Token'lar bellekte durur; `POST /api/reset` hepsini siler.

| Dosya | Ne yapar |
|---|---|
| `oturumlar.py` | Token deposu: `{rol, ogrenci_id, kapi, olusturma}` |
| `resimli_sifre.py` | 9 resimlik havuz, doğrulama, hata sayısı (yalnızca "Öğretmenine sorabilirsin" mesajı için; kilit yok) |
| `bagimliliklar.py` | `aktif_kullanici`, `aktif_ogrenci`, `ogretmen_gerekli`, `yol_yetkisi` |
| `router.py` | `/api/auth` uçları |

| Uç | Ne yapar |
|---|---|
| `GET /api/auth/classes/{kod}/students` | `[{id, ad, avatar_rengi}]`: iki kapıda da aynı liste; kademeli ya da aşama bilgisi yok |
| `GET /api/auth/picture-pool` | 9 resmin id'leri |
| `POST /api/auth/login` | `{sinif_kodu, ogrenci_id, resimler, kapi}` → `{token, ogrenci_id, ad, kapi, sade_gorunum_varsayilan}`; yanlış sıra 401 |
| `POST /api/auth/teacher-login` | `{pin}` → `{token, rol}` |
| `GET /api/auth/me`, `POST /api/auth/logout` | Bu cihazda kim var; çıkış |

**Yetki kuralları.** Token `Authorization: Bearer <token>` başlığıyla gönderilir.
- Yolda `{ogrenci_id}` ya da sorguda `?ogrenci=` olan uçlar (`/api/play/...`, `/api/prep/...`, `/api/students/{id}/...`)
  ve gövdede öğrenci taşıyan hamleler (`/api/sessions/{id}`, teşekkür kartı) yalnızca token'daki öğrenci içindir.
- Öğretmen uçları (`/api/teacher/*`, `POST /api/play/decisions*`, sınıf eşleştirmesi `/api/match`, demo kısayolu,
  `/api/reset`) öğretmen token'ı ister. Öğretmen token'ı her şeye erişir.
- Öğrenci token'ıyla `/api/class` arkadaşların yalnızca adını, güçlü adımlarını ve iletişim tercihini döner.
- Kapı (`ozel` | `ogrenci`) yalnızca arayüzün görünümünü seçer. Kademeli kurallar öğretmenin ayarından gelir.

**İki mod** (`.env` ya da ortam değişkeni):
- `GIRIS_ZORUNLU=0` ya da tanımsız (demo modu): token'sız istek öğretmen yetkisiyle kabul edilir. Eski testler,
  `demo.py` ve sunum kısayolu bu sayede çalışır. Geçersiz token yine 401 döner.
- `GIRIS_ZORUNLU=1`: token şarttır; çevrimiçi yayında bu kullanılmalı.
- `OGRETMEN_PIN`: yoksa demo değeri `1234` kullanılır ve sunucu başlarken bir uyarı yazar.

## Canlı katman (`canli/`)
Birlikte Oyna'yı iki ayrı cihazdan oynamak için. Tek sunucu süreci, durum bellekte (veritabanı ya da Redis yok):
**uygulama tek örnek olarak çalıştırılmalı.** Oturum kuralları değişmez; canlı katman yalnızca bağlantı, lobi ve
bildirim ekler. WebSocket mesajlarının tam tablosu `canli/__init__.py` dosyasındadır.

| Dosya | Ne yapar |
|---|---|
| `baglantilar.py` | Bağlantı yöneticisi. Her bağlantının bir gözcüsü öğrenci özetini hesaplar, yalnızca değişeni gönderir |
| `varlik.py` | Kim bağlı: WebSocket açıksa bağlı; REST yedeğinde son 30 sn içinde görülen |
| `lobi.py` | "Oyuna hazırım" listesi, davetler, 4 haneli kodlar, öğretmenin eşleştirmesi. Kademeli öğrenci önce, tanıdık akran kuralı korunur |
| `durum.py` | Öğrenci özeti (yalnızca `ogrenci_gorunumu`) ve öğretmenin bağlantı tablosu; kopmada oturumu duraklatır |
| `mesajlar.py` | Oturum içi hazır cümle, emoji ve öğretmen izin verirse en çok 80 karakterlik yazı. Oturum bitince silinir |
| `ws.py`, `router.py` | `/ws/canli` ve REST yedeği `/api/live` |

| Uç | Ne yapar |
|---|---|
| `WS /ws/canli?token=...` | Canlı bağlantı; kötü token 4401 ile kapanır |
| `GET /api/live/me` | WebSocket açılamazsa saniyede bir yoklanan özet |
| `POST /api/live/ready` | `{"hazir": true}` "Oyuna hazırım", `false` "Şimdi değil" (sayılmaz, cezasız) |
| `POST /api/live/invites/{id}` | `{"kabul": true}` "Başlayalım"; ikisi de kabul edince oturum açılır |
| `POST /api/live/code`, `POST /api/live/code/{kod}` | 4 haneli oyun kodu oluştur / koda katıl (15 dk geçerli) |
| `POST /api/live/messages` | `{oturum_id, tur: kalip \| emoji \| yazi, deger}` |
| `GET /api/live/class` (öğretmen) | Her öğrencinin bağlantı durumu: bağlı, bekliyor, oturumda, duraklatıldı, bağlı değil |
| `POST /api/live/pair` (öğretmen) | `{a, b}`: iki öğrenciye davet gönderir |
| `PUT /api/live/free-text` (öğretmen) | `{a, b, izin}`: bir ikili için serbest yazıya izin |

**Kurallar.** "Şimdi değil" hiçbir yerde sayılmaz. Geri sayım yok. Kopma ceza değildir: canlı oturum duraklar
(`durum: "duraklatildi"`), mola ya da ayrılma sayılmaz, iki taraf dönünce kaldığı yerden sürer. Öğretmen yalnızca
bağlantı durumunu görür, mesaj içeriğini görmez. Aşama 2→3 kararında öğretmenin seçtiği ilk yeni arkadaşa
kendiliğinden davet gider.

**Tek adres.** `frontend/dist` varsa (`npm run build` sonrası) `main.py` arayüzü `/` altında sunar; bilinmeyen yollar
`index.html`'e düşer, `/api` ve `/ws` yolları önceliklidir. Böylece her şey tek porttan (8000) çalışır.
`IZINLI_ADRESLER` (virgülle) CORS'a izin verilen adreslerdir; boşsa yalnızca localhost. Sunucu dışarıya açıkken
(`--host 0.0.0.0`, Render, Railway) `GIRIS_ZORUNLU=0` ise başlangıçta uyarı yazılır.

## Hazırlık köşesi paketi (`hazirlik/`)
Akranla eşleşmeden önce isteğe bağlı alıştırma alanı. Herkese açık; Aşama 0–1'de önerilir. Not, puan,
sıralama yok; her istasyon atlanabilir. Öğrencinin yazdığı metin saklanmaz ve loglanmaz; yalnızca
sayılar (`tur_tamam`, `isinma`, `kalip`, `anlatma`) ve son tarih tutulur. Aşama 0'dan 1'e geçiş
önerisi en az 1 ısınma provası ister (`ogretmen_paneli/gecis.py`).

| Dosya | Ne yapar |
|---|---|
| `ilerleme.py` | Sayılar, dört istasyon, "sıradaki önerim", prova arkadaşı açıklaması |
| `tur.py` | Uygulama turu (`data/hazirlik_turu.json`) |
| `prova_arkadasi.py` | Yarım harita'yı kurallı prova arkadaşıyla oynatır; yapay zekâ yok. Oyun temadan ters sırayla seçilir; yanlış cevap `eleyenler` haritasındaki ipucunu vurgular |
| `kaliplar.py` | Sohbet kalıpları (`data/sohbet_kaliplari.json`); "işe yarar" bilgisi seçimden sonra açılır |
| `anlatma_provasi.py` | Anlatma provası: yapay zekâdan kısa geri bildirim ve bir soru; 8 sn, yasak/yargı kelimesi ya da hata → `data/yedek_provalar.json` |
| `router.py` | `/api/prep` uçları |

| Uç | Ne yapar |
|---|---|
| `GET /api/prep/{id}` | Panel özeti: istasyonlar (`denendi`/`denenmedi`), sıradaki önerim, `oneriliyor`, anlatma adımları |
| `GET /api/prep/tour` | Uygulama turunun adımları |
| `POST /api/prep/{id}/tour/complete` | Turu tamamlandı say |
| `POST /api/prep/{id}/warmup` | Prova arkadaşıyla ısınma provası aç |
| `GET /api/prep/warmup/{prova}` | Prova görünümü (doğru cevap ve prova arkadaşının paylaşmadığı ipuçları gizli) |
| `POST /api/prep/warmup/{prova}` | Hamle `{"tur","deger"}`: `ipucu_paylas`, `hazir_cumle` (yalnızca listeden ya da emoji), `cevap`, `mola`, `devam`, `ayril` |
| `GET /api/prep/phrases` | Sohbet kalıbı durumları |
| `POST /api/prep/{id}/phrases/start` | İstasyonu aç, tur kimliği al (sayaç turda bir kez artar) |
| `POST /api/prep/{id}/phrases` | `{"tur","durum","secim"}` → açıklama ve işe yarayan seçenekler |
| `POST /api/prep/{id}/explain` | `{"adim":"M3","metin":"..."}` (10–400 karakter; kısa metinde yapay zekâ çağrılmaz) → `geri_bildirim`, `arkadasin_sorusu`, `ipucu`, `kaynak` |

## Birlikte Oyna paketi (`birlikte_oyna/`)
Arayüzdeki Birlikte Oyna sekmesinin beş adımı; her adımın kendi dosyası var.

| Adım | Dosya | Ne yapar |
|---|---|---|
| 1 Tercihler | `tercihler.py` | Tercihleri kaydeder ve değişiklik geçmişini tutar; her seçimin oturumda neyi değiştirdiğini açıklar; "Bugün ne olacak?" planını hazırlar |
| 2 Isınma oyunu | `isinma.py` | Öğrencinin dünyasından oyun seçer (aynı ikili aynı oyunu tekrar oynamaz); ipucu, hazır cümle, cevap kuralları; bitiş özeti (deneme, paylaşılan ipucu, süre) |
| 3 Öğretmen kararı | `ogretmen_karari.py` | Öneriyi uygular ya da bekletir; her kararı not ve zamanla kaydeder; son kararı geri alır |
| 4 Uzman istasyonu | `uzman_istasyonu.py` | Diyalog kartı (LLM ya da hazır kart, temaya uygun ortak görev); açıklama en az bir tam cümle; ortak görev ve anlama kontrolü; skor artışı ve bitiş özeti |
| 5 Sınıf köprüsü | `sinif_koprusu.py` | Taşı kim, hangi adımda, ne zaman koydu; doluluğa göre sınıf mesajı; sıralama yok |
| Rehber ve sunum | `rehber.py`, `demo_kisayolu.py` | Şeritteki 1-5 düğmelerinin içeriği; sunumda istenen adıma geçiş |
| Yardımcı | `oturum.py`, `akis.py`, `router.py`, `ortak.py` | Oturumu açar ve hamleyi doğru adıma yönlendirir; öğrencinin hangi adımda olduğunu hesaplar; `/api/play` uçları |

| Uç | Ne yapar |
|---|---|
| `GET /api/play/flow/{id}` | Beş adımın durumu (`tamam`, `aktif`, `sirada`, `atlandi`) ve aktif adım |
| `GET/PUT /api/play/preferences/{id}` | Tercihler, etkileri, son 5 değişiklik |
| `PUT /api/play/ready/{id}` | "Hazırım" bildirimi |
| `GET /api/play/plan/{id}?es=P1` | "Bugün ne olacak?" kartı (es verilirse o arkadaşla) |
| `GET /api/play/warmup/games?tema=uzay` | Isınma oyunları (cevapsız) |
| `GET /api/play/decisions?ogrenci=P7` | Bekleyen öneri, son karar, geçmiş |
| `POST /api/play/decisions/{id}` | `{"karar":"uygula","gerekce":"...","yeni_arkadas":"P5"}`; `yeni_arkadas` yalnızca Aşama 2 → 3 önerisinde ve önerideki adaylardan biri (aksi 409) |
| `GET /api/play/class-opening/{id}` | Sınıfa açılma kartı: adımlar, sıradaki adım, durum (`yolda`, `onay_bekliyor`, `acildi`) |
| `POST /api/play/stage/{id}/back` | Öğrenci önceki aşamaya döner (açıklama istenmez, kayda `ogrenci` kaynağıyla geçer) |
| `POST /api/play/decisions/undo` | Son kararı geri al |
| `GET /api/play/bridge` | Köprü: taşlar (adlarla), mesaj, kalan taş |
| `GET /api/play/steps/{adim}?ogrenci=P7` | Adım rehberi (şeritteki 1-5 düğmeleri): amaç, kim ne yapar, kurallar, öğretmene not, canlı veri |
| `POST /api/play/demo/jump/{adim}` | Sunum kısayolu: demoyu baştan kurar, önceki adımları gerçek hamlelerle tamamlar |

## Uçlar
| Uç | Ne yapar |
|---|---|
| `GET /api/saglik` | Bağlantı ve LLM durumu |
| `GET /api/class`, `GET /api/topic`, `GET /api/students/{id}` | Sınıf, konu (cevaplar gizli), tek öğrenci |
| `PUT /api/students/{id}/preferences` | Tercih profili |
| `PUT /api/students/{id}/ready` | "Hazırım" düğmesi `{"hazirim": true}` |
| `POST /api/diagnose` | Teşhis, adım skoru = doğru oranı |
| `POST /api/match` | `{}` sınıfın eşleşmesi, `{"ogrenci_id":"P7"}` o öğrencinin çiftleri |
| `POST /api/sessions` | `{"ogrenci_a":"P7","ogrenci_b":"P1"}` → oturum. Tip boşsa aşama 1 = `isinma`, değilse `uzman_istasyonu` |
| `GET /api/sessions/{id}?ogrenci=P7` | Saniyede bir yoklanır. `benim_ipuclarim` yalnızca o öğrencinin ipuçları |
| `POST /api/sessions/{id}` | Hamle `{"ogrenci","tur","deger"}`. `tur`: `ipucu_paylas` (deger = ipucu id), `hazir_cumle`, `sira_gec`, `aciklama` (anlatan yazar, sıra öğrenene geçer), `ortak_gorev` (iki öğrenci de cevaplar, deger = seçenek no), `anlama_kontrolu` (deger = seçenek no), `mola`, `devam` |
| `POST /api/bridge-card` | `{"ogrenci_a","ogrenci_b"}` → `kart`, `kaynak` (`llm` ya da `yedek`) |
| `GET /api/teacher/overview` | `isi_haritasi`, `sinif_koprusu`, `oneriler`, öğrenci özetleri |
| `POST /api/teacher/suggestions/{id}` | `{"karar":"uygula"}` ya da `{"karar":"yok_say"}`, isteğe bağlı `gerekce` |
| `POST /api/reset` | Demoyu başa sarar. Her provadan önce çağır |

Kurallar: sıra kimdeyse yalnızca o hamle yapar (yoksa 409). Yanlış anlama kontrolü can götürmez, `ipucu_acildi` olur ve tekrar denenir. Doğru cevaplar hiçbir yanıtta görünmez.

## Demo akışı (tests/test_demo.py ile aynı)
1. `GET /api/students/P7`: Deniz'in tercih profili (sade mod, yazılı, trenler)
2. `POST /api/sessions` P7+P1 → ısınma. İpuçları paylaşılır, doğru istasyon seçilir → `yeni_istasyon`
3. `GET /api/teacher/overview` → "Deniz Aşama 2'ye geçmeye hazır olabilir (3 oturuma dayanıyor)" → `POST .../suggestions/asama-P7` uygula
4. `POST /api/sessions` P7+P1 → uzman istasyonu, odak M3, anlatan Deniz. Açıklama, sıra geçer, Ada anlama kontrolü → `kopru_tasi`, Ada M3 0.40 → 0.65
5. `sinif_koprusu.tamamlandi` = true

## LLM bağlantısı
`ai.py` içindeki `llm_kart` Anthropic ve OpenAI uyumlu API'leri `httpx` ile çağırır. Ayarlar ortam değişkenlerinden ya da repo kökündeki `.env` dosyasından okunur: `LLM_PROVIDER` (anthropic | openai), `LLM_API_KEY`, `LLM_MODEL` (isteğe bağlı). Prompt `SISTEM_PROMPTU` sabitindedir. Yanıt `KopruKarti` şemasıyla doğrulanır. Tanı ya da etiketleme ifadesi içeren kartlar (`YASAK_IFADELER`) reddedilir. Anahtar yoksa, hata çıkarsa ya da yanıt 8 sn'yi aşarsa yedek kart kullanılır. API anahtarı koda yazılmaz.
