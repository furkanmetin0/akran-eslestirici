# KöprüAçık: Claude Code için proje notları

Bu dosya, projeye VS Code'daki Claude Code ile devam ederken bağlam sağlar. claude.ai'deki
önceki sohbette kararlaştırılanların özetidir.

## Proje
- 30 saatlik hackathon, tema "Eğitim Eşitliğinde Yapay Zeka". 3 kişilik ekip (Furkan, Sudenaz Özkul, bir kişi daha).
- KöprüAçık: kaynaştırma sınıfındaki otizmli öğrenciyi önce oyunla tanıdık bir akranına ısındırır,
  sonra aynı derste hem öğrenen hem öğreten bir sınıf arkadaşı yapar. Öğretmen tek panelden izler.
- Konu: 5. sınıf Kesirler. Adımlar: M1 modelden kesri okuma, M2 denk kesirler, M3 karşılaştırma, M4 günlük hayat.
- Demo öğrencisi Deniz (P7, kademeli program, aşama 1, tanıdık akranlar Ada P1 ve Cemre P3) ve 6 arkadaşı. Sınıf hayalidir.
- Repo: https://github.com/furkanmetin0/akran-eslestirici, çalışma dalı `ozellik/mvp-arayuz`.
  `main` korumalı: PR, 1 onay, `backend`, `icerik`, `frontend` kontrolleri. PR sahibi kendi PR'ını onaylayamaz.

## Değişmez kurallar (etik ve güvenlik)
- Ekranda hiçbir yerde "otizm" kelimesi geçmez; ayrı bir "otizm modu" ya da bölümü yoktur.
- Sistemde tanı, duygu çıkarımı ya da kişilik etiketi tutulmaz. Öğretmen panelinde duygu verisi yoktur.
  "Nasıl hissediyorum?" seçimi hiçbir yere gönderilmez.
- Öneriler LLM'den değil açık kurallardan gelir; dayandığı veri görünür; son karar öğretmenindir.
- Kimsenin eksiği arkadaşlarına gösterilmez (Arkadaşlarım sayfası yalnızca güçlü adımları gösterir).
- Rekabet, sıralama, can kaybı, süre baskısı yok. Yanlış cevap ipucu açar.
- `.env` repoya girmez; API anahtarı yalnızca ortam değişkeninden ya da `.env`'den okunur.
- Öğrenci verisi repoya girmez.

## Çalıştırma (Windows PowerShell)
- Tek komut: ana klasörde `.\baslat.ps1` (backend ve frontend'i ayrı pencerelerde açar).
- Elle: `cd backend` → `.venv\Scripts\Activate.ps1` → `uvicorn main:app --reload`; ayrı pencerede `cd frontend` → `npm run dev`.
- `uvicorn main:app` mutlaka `backend` klasöründe çalıştırılır.
- PowerShell `&&` desteklemez; komutlar ayrı satırlarda.
- Uygulama: http://localhost:5173, API belgesi: http://localhost:8000/docs.

## Kontroller (her değişiklikten sonra)
- Backend: `cd backend` → `ruff check .` → `ruff format --check .` → `pytest -q` (şu an 137 test geçiyor).
  `tests/conftest.py` testleri demo modunda başlatır (`GIRIS_ZORUNLU=0`, `OGRETMEN_PIN=1234`).
- Frontend: `cd frontend` → `npm run build` (tsc + vite).
- İçerik: `python scripts/icerik_kontrol.py` (PyYAML gerekir; `backend\.venv` Python'uyla çalıştırın).

## Mimari
- Backend: FastAPI (Python 3.11+), bellekte durum (`backend/state.py`, JSON'dan yüklenir, `POST /api/reset`).
  - `engine.py`: eşleştirme (açık < 0,5, güçlü ≥ 0,75, iki yönlü bonus, tanıdık akran kuralı, dönüşüm).
  - `birlikte_oyna/`: beş adımın modülleri: `tercihler.py`, `isinma.py`, `ogretmen_karari.py`,
    `uzman_istasyonu.py`, `sinif_koprusu.py`; ayrıca `kesif.py` (Aşama 0), `tesekkur.py`, `rehber.py`,
    `demo_kisayolu.py`, `akis.py`, `oturum.py`, `eslesme.py`, `router.py` (`/api/play/...`).
  - `ogretmen_paneli/`: `ogrenci_karti.py`, `kademeli.py`, `router.py` (`/api/teacher/students/...`),
    `gecis.py` (aşama geçiş kurallarının tek kaynağı; sayılar aşamanın başından itibaren:
    0→1 keşif + en az 1 ısınma provası + "Hazırım"; 1→2 en az 3 oturum, en çok 1 mola + "Hazırım";
    2→3 en az 1 uzman istasyonu + en az 1 anlatma provası + "Hazırım"),
    `sinifa_acilma.py` (öğrencinin "Sınıfa açılma" kartı, ilk yeni arkadaş adayları ve öğretmenin seçimi;
    Aşama 3'te motor bu ikiliye öncelik verir; öğrenci `POST /api/play/stage/{id}/back` ile geri döner).
  - `hazirlik/`: Hazırlık köşesi (`/api/prep/...`): `ilerleme.py` (sayılar, istasyonlar, sıradaki önerim),
    `tur.py` (uygulama turu), `prova_arkadasi.py` (kurallı prova arkadaşı, yapay zekâ yok),
    `kaliplar.py` (sohbet kalıpları), `anlatma_provasi.py` (yapay zekâ + `data/yedek_provalar.json`), `router.py`.
    Öğrencinin yazdığı metin saklanmaz; yalnızca sayılar ve tarih tutulur.
  - `kimlik/`: giriş ve yetki (`/api/auth/...`). `oturumlar.py` (bellekte token), `resimli_sifre.py`
    (9 resim, demo şifreleri `data/giris.json`, hata sayısı yalnızca "Öğretmenine sorabilirsin" için; kilit yok),
    `bagimliliklar.py` (`aktif_kullanici`, `aktif_ogrenci`, `ogretmen_gerekli`, `yol_yetkisi`), `router.py`.
    Öğrenci token'ı yalnızca kendi `{ogrenci_id}` uçlarını kullanır; öğretmen uçları PIN ister; öğrenciye giden
    `/api/class` arkadaşların açığını ve programını içermez. `GIRIS_ZORUNLU=0`/tanımsız: token'sız istek öğretmen
    sayılır (demo modu). Kapı (`ozel`/`ogrenci`) yalnızca görünümü seçer; hiçbir yerde kaydedilip gösterilmez.
  - `ogretmen.py`: ısı haritası ve öneri kuralları (aşama geçişi, sık mola, anlatıcı adayı, sınıf geneli).
  - `ai.py`: Anthropic/OpenAI httpx ile, 8 sn zaman aşımı, Pydantic şeması, yasak etiket ve yargı kelimeleri
    (köprü kartı `llm_kart`, anlatma provası `prova_geri_bildirimi`),
    başarısızlıkta `data/yedek_kartlar.json`. Canlı LLM henüz hiç denenmedi (anahtar yok).
  - `backend/app/` eski üniversite iskeleti (BKT); `app/main.py` yeni uygulamayı yeniden dışa aktarır.
- Frontend: React 19 + Vite + TypeScript, düz CSS (`src/styles.css`), saniyede bir yoklama (WebSocket yok).
  - `src/birlikte-oyna/`: Birlikte Oyna sayfası ve adım bileşenleri; `adim-rehberi/` şeritteki 1-5 düğmelerinin panelleri.
  - `src/hazirlik/`: Hazırlık sayfası ve dört istasyon (tur, prova ısınması, sohbet kalıpları, anlatma provası).
  - `src/ogretmen/`: öğrenci kartı (Hazırlık sayıları dahil), kademeli yönetim, ikili geçmişi.
  - `src/pages/`: Keşfet (ana sayfa = Çocuk alanı), Etkinlikler, Arkadaşlarım, Profil, Öğretmen, Kısa teşhis.
  - `src/giris/`: giriş ekranı (iki eşit kapı: "Özel birey girişi" adım adım, "Öğrenci girişi" tek ekran; altta
    öğretmen girişi). Kapı adları yalnızca `metinler.ts`'te. `kimlik.ts`: token `sessionStorage`'da, `useKimlik()`
    (`ogrenciId`, `ogretmen`, `ozel`). Bu cihazın öğrencisi artık buradan gelir; `BEN` sabiti yoktur.
    Özel kapı: sade menü (Keşfet, Hazırlık, Birlikte Oyna, Profil), sade görünüm başta açık. Öğretmen: Öğretmen
    sekmesi, "Öğrenci gibi gör" seçici, Birlikte Oyna'da iki ekran yan yana ve demo kısayolları.
  - `src/cocuk-alani/`: Bugün ne olacak, yol haritası, Sınıfa açılma kartı, tanıdık arkadaşlar, yeni aşama kartı.
    Kademeli programdaki öğrencide ana sayfa bu kartları kendiliğinden gösterir (hangi kapıdan girerse girsin).
  - Görsel dil `kopruacik-web-v3` / `paneller` tasarımından: Lexend + Nunito (@fontsource), krem zemin,
    karakter çizimleri `public/cizimler/` (`components/Avatar.tsx`).
  - Sade görünüm, hareketi azalt, ses ayarları `App.tsx`'te; mobilde alt sekme çubuğu.

## Demo akışı (3 dakika)
Giriş bilgileri: sınıf kodu `KOPRU5`; Deniz'in resimli şifresi Güneş, Ağaç, Balık (diğerleri `backend/data/giris.json`);
öğretmen PIN'i `.env`'deki `OGRETMEN_PIN`, yoksa `1234`. Geliştirmede ya da `?demo=1` ile "Demo: Deniz olarak gir" düğmesi var.
Sunumu öğretmen olarak açın: Birlikte Oyna'da iki ekran yan yana ve "Bu adıma atla (demo)" yalnızca öğretmende görünür.
0. (İsteğe bağlı, 30 sn) Hazırlık: Deniz prova arkadaşıyla bir ısınma provası oynar; kartta "Prova arkadaşı bir bilgisayar programıdır" yazar.
1. Birlikte Oyna: Deniz ve Ada tercihlerini görür, "Bugün ne olacak?" planını açar, ikisi de "Hazırım, başlayalım".
2. Isınma: ipuçlarını paylaşıp Çınar İstasyonu'nu seçerler. Deniz başarı kartında **Hazırım**'a basar.
3. Öğretmen kararı: "Deniz Aşama 2'ye geçmeye hazır olabilir" → Uygula (Öğretmen sekmesi ya da Birlikte Oyna'daki kart).
4. Uzman istasyonu: Deniz M3'ü yazarak anlatır, ortak görev, Ada'nın sorusu (doğrusu 2/5), köprü taşı, teşekkür kartı.
5. Sınıf köprüsü 8/8 tamamlanır.
- Şeritteki adıma tıklayıp "Bu adıma atla (demo)" ile istenen adımdan başlanabilir.

## Açık işler
- Hackathon kuralları: önceden yazılmış koda izin var mı, organizatöre yazılı sorulmalı (en büyük risk).
- Canlı LLM'i bir API anahtarıyla denemek, 4 senaryoda prompt kalite turu, 8 sn zaman aşımı testi.
- `backend/app/` eski iskeleti ve `icerik/` klasöründeki eski türev içeriğini temizlemek; CI'ı Kesirler içeriğine bağlamak.
- Üçlü grupta "kontrol eden" rolü (kapsam dışı bırakıldı).
- Uzman görüşmesi, rakip taraması, sunum slaytları, yedek demo videosu, ikinci laptop kurulumu.
- `main`'e yeni PR: `ozellik/mvp-arayuz` daha önce squash ile birleşti; yeni dal `main`'den açılmalı.

## Çalışma tarzı
- Türkçe yanıt; kısa, net cümleler.
- Commit'ler küçük ve açıklamalı; push'u Furkan yapar.
