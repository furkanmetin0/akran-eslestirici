# Uygulama planı: Hazırlık köşesi (yapay zekâ ile alıştırma ve ısınma paneli)

> **Claude Code için:** Bu dosya tek başına uygulanacak bir iş paketidir. Önce `CLAUDE.md`'yi, sonra bu
> dosyanın tamamını oku. Plan modunda başla: değiştireceğin dosyaları ve testleri listele, onay bekle.
> Aşamaları (A1 → A6) sırayla yap; her aşamanın sonunda kontrolleri çalıştır, sonucu yaz ve ayrı bir
> commit at. Bir kural belirsizse kendin karar verme, sor.

## 1. Amaç

Kademeli programdaki öğrenci, sınıf arkadaşlarıyla eşleşmeden önce uygulamayı **tek başına ve baskısız**
tanıyabilmeli, ısınma oyununu ve anlatmayı bir **bilgisayar arkadaşıyla** prova edebilmeli. Böylece akranla
ilk oturumda ekran, düğmeler ve sıra alma artık tanıdık olur.

Bugün uygulamada bu boşluk var: Aşama 0 (Keşif) yalnızca dört karelik bir hikayeden ibaret; öğrencinin
bir şeyi deneyerek öğrenebileceği bir alan yok. Bu paket o alanı ekler.

**Panelin adı:** "Hazırlık köşesi" (sayfa başlığı "Hazırlık köşem"). Menüde "Hazırlık".

## 2. Değişmez kurallar (bu paket için)

Bunlar `CLAUDE.md`'deki kurallara ektir; hiçbiri esnetilmez.

1. **Ekranda "otizm" kelimesi ve hiçbir tanı ifadesi geçmez.** Panel herkese açıktır; yalnızca kademeli
   programdaki öğrenciye (Aşama 0–1) **önerilir**. Kimse "farklı" gösterilmez.
2. **Bilgisayar arkadaşı kendini açıkça bilgisayar olarak tanıtır.** Adı "Prova arkadaşı"dır, insan adı ve
   insan fotoğrafı yoktur. Her ekranda şu cümle görünür: "Prova arkadaşı bir bilgisayar programıdır; gerçek
   bir arkadaş değildir. Burada yaptıkların yalnızca alıştırmadır."
3. **Not, puan, doğru/yanlış sayacı, sıralama yoktur.** Geri bildirim kısa, olumlu ve somuttur. Yanlış seçim
   yalnızca bir ipucu açar.
4. **Öğrencinin yazdığı serbest metin saklanmaz.** Yalnızca sayılar ve tarih tutulur (kaç alıştırma, ne
   zaman). Öğretmen panelinde öğrencinin yazdıkları görünmez. Yapay zekâya giden metin loglanmaz.
5. **Yapay zekâ yalnızca "anlatma provası"nda kullanılır** ve her zaman bir yedeği vardır (8 sn zaman aşımı,
   hazır geri bildirim). Isınma provasındaki prova arkadaşı kurallı (deterministik) bir programdır; yapay
   zekâ gerektirmez, internetsiz çalışır.
6. **Hazırlık zorunlu değildir.** Her istasyon atlanabilir; "Bugünlük bu kadar" her an mümkündür. Hiçbir
   ekranda süre baskısı yoktur.
7. Sade görünüm, hareketi azalt ve ses ayarları bu panelde de geçerlidir. Prova arkadaşının "düşünme"
   gecikmesi `hareketsiz` sınıfında sıfırlanır.

## 3. Panelin içeriği: dört istasyon

| # | İstasyon | Öğrenci ne yapar | Yapay zekâ | Süre |
|---|---|---|---|---|
| 1 | **Uygulamayı tanı** | Oturum ekranının birebir kopyasında, sonuçsuz bir "deneme modunda" adım adım ilerler: Mola ver düğmesine basar, sıra göstergesini görür, hazır cümle ve emoji gönderir, "Bugünlük bitir"i dener. Her adımda tek cümlelik açıklama | Yok | 3 dk |
| 2 | **Isınma provası** | "Yarım harita" oyununu prova arkadaşıyla oynar: ipuçlarının yarısı öğrencide, yarısı prova arkadaşında. Sırayla paylaşırlar, doğru yeri öğrenci seçer | Yok (kurallı program) | 3 dk |
| 3 | **Sohbet kalıpları** | Kısa durumlarda ne diyebileceğini seçer: "Arkadaşın ipucunu paylaştı. Ne dersin?" → seçeneklerden biri. Her seçenek için nazik bir açıklama; tek "doğru" yok, "işe yarar" olanlar işaretlenir | Yok | 2 dk |
| 4 | **Anlatma provası** | Güçlü olduğu adımı (örneğin Deniz için M3) 1–3 cümleyle yazar. Kısa ve olumlu bir geri bildirim ile "Arkadaşın bunu sorabilir" sorusu gelir; isterse o soruya da cevap yazar | Evet, yedekli | 3 dk |

Panelin üstünde: öğrencinin kendi ilerlemesi (hangi istasyonları denedi, durak gibi; karşılaştırma yok) ve
"Sıradaki önerim" kartı (henüz denenmemiş ilk istasyon).

## 4. Akışla bağlantı (kademeli köprüye etkisi)

- **Aşama 0 geçiş koşulu genişler** (`backend/ogretmen_paneli/gecis.py`):
  `Keşif tamamlandı` + **`En az 1 ısınma provası`** + öğrenci "Hazırım" dedi.
  Sabit: `HAZIRLIK_EN_AZ_ISINMA_PROVASI = 1`. Öğrenci kartındaki koşul listesi ve adım rehberi bu
  kaynaktan otomatik beslenir; tablo dokümantasyonu (dosyanın başındaki docstring) güncellenir.
- **Aşama 1'de koşul değişmez.** Hazırlık köşesi bu aşamada da açık ve önerilir; yaptıkları öneri koşullarına
  sayılmaz, yalnızca öğrenci kartında bilgi olarak görünür.
- **Keşif ekranı** (`KesifEkrani.tsx`): dört karenin sonunda "Hazırlık köşesinde dene" düğmesi.
- **"Bugün ne olacak?" kartı** (`BugunPlani.tsx`): öğrenci Aşama 0–1'deyse "İstersen önce Hazırlık köşesinde
  prova arkadaşıyla deneyebilirsin" bağlantısı.
- **Keşfet ana sayfası**: "Bugün birlikte ne yapalım?" kartlarından biri Hazırlık köşesine gider
  (öneri: "Renkleri Keşfet" kartı profilde kalır; yeni beşinci kart "Önce Dene" eklenir, ızgara 5 sütun
  yerine masaüstünde 5'li, mobilde 2'li akar) — tasarımı bozuyorsa 4 kart korunur ve "Kesirleri Tanı"
  kartının yanına küçük bir bağlantı konur. Karar verirken ekran görüntüsüyle kontrol et.
- **Öğretmen öğrenci kartı**: yeni "Hazırlık" bölümü: uygulama turu tamamlandı mı, ısınma provası sayısı,
  sohbet kalıbı sayısı, anlatma provası sayısı, son tarih. **Öğrencinin yazdığı metin yok.**

## 5. Mimari

### 5.1 Backend: yeni paket `backend/hazirlik/`

| Dosya | Sorumluluk |
|---|---|
| `__init__.py` | Paketin özeti ve dört istasyonun listesi (docstring) |
| `tur.py` | "Uygulamayı tanı" adımları: `data/hazirlik_turu.json`'dan yüklenir; adım tamamlama |
| `prova_arkadasi.py` | Isınma provası: oyunu kurar (öğrencinin teması, aynı oyunu tekrar vermez), prova arkadaşının hamleleri, cevap kontrolü |
| `kaliplar.py` | Sohbet kalıpları: `data/sohbet_kaliplari.json` durumları, seçim geri bildirimi |
| `anlatma_provasi.py` | Anlatma provası: girdiyi doğrular, `ai.prova_geri_bildirimi` çağırır, yedek kart |
| `ilerleme.py` | Öğrenci başına sayılar ve tarih (`state.HAZIRLIK`), panel özeti, "sıradaki önerim" |
| `router.py` | `/api/prep/...` uçları |

`main.py`'de router eklenir: `app.include_router(hazirlik_router)`.

### 5.2 Durum (`backend/state.py`)

```python
HAZIRLIK: dict = {}         # ogrenci_id -> {"tur_tamam": bool, "isinma": int, "kalip": int,
                            #                "anlatma": int, "son": iso | None}
PROVA_OTURUMLARI: dict = {} # "h1" -> prova arkadaşıyla ısınma oturumu (bellekte, sıfırlamada temizlenir)
```

- `reset()` ikisini de temizler. Demo geçmişi: P7 (Deniz) için `{"tur_tamam": True, "isinma": 2,
  "kalip": 1, "anlatma": 1}` (Aşama 1'de olduğu için Aşama 0 koşulu geçmişte sağlanmış görünsün).
- Serbest metin **hiçbir yerde** tutulmaz; `PROVA_OTURUMLARI` içinde de yalnızca seçilen ipucu id'leri ve
  hazır cümle metinleri (bunlar içerik dosyasından gelir) bulunur.

### 5.3 Prova arkadaşının kuralları (`prova_arkadasi.py`)

Oyun verisi mevcut `data/isinma_oyunlari.json`'dan gelir; `birlikte_oyna/isinma.py` içindeki oyun seçme
mantığı yeniden kullanılır (kopyalanmaz). Öğrenci `ipuclari_a`'yı, prova arkadaşı `ipuclari_b`'yi alır.
İlk sıra öğrencinindir.

```
Öğrenci ipucu ya da hazır cümle paylaşır  → sıra prova arkadaşına geçer
Prova arkadaşının hamlesi (aynı istekte hesaplanır, yanıtta "bekle_ms": 1200 ile döner):
  - paylaşmadığı ipucu varsa:  "Benim ipucum şu:" + bir ipucu   → sıra öğrenciye
  - hepsini paylaştıysa ve öğrenci henüz cevap vermediyse:
      "İpuçlarımızı birleştirelim. Hangi yer olabilir? Sen seç." → sıra öğrenciye
Öğrenci cevap seçer (sıradan bağımsız):
  - doğru:  "Birlikte bulduk! Akranınla da tam böyle olacak."  → bitti
  - yanlış: "Bir daha bakalım. İpuçlarından birini yeniden okuyalım." + o seçeneği eleyen ipucunun vurgusu
Mola / devam / bugünlük bitir: Birlikte Oyna'daki ile aynı davranış; prova arkadaşı "Tamam, bekliyorum." der
```

Prova arkadaşı **hiçbir zaman cevabı söylemez** ve öğrencinin yerine seçim yapmaz. Hamleleri tamamen
belirlenimlidir: aynı girdi aynı yanıtı verir (test edilebilir).

### 5.4 Yapay zekâ: anlatma provası (`backend/ai.py`)

Yeni fonksiyon `prova_geri_bildirimi(girdi) -> (dict, "llm" | "yedek")`, mevcut `kopru_karti` ile aynı
desende: 8 sn zaman aşımı, Pydantic şeması, yasak ifade denetimi, hata olursa yedek.

```python
class ProvaGeriBildirimi(BaseModel):
    geri_bildirim: str      # en çok 220 karakter; olumlu ve somut: neyi iyi anlattığını söyler
    arkadasin_sorusu: str   # en çok 120 karakter; akranın sorabileceği tek bir soru
    ipucu: str | None = None  # anlatım çok kısaysa: "Bir örnek eklersen arkadaşın daha kolay anlar."
```

- Doğrulayıcılar: `YASAK_IFADELER`'e ek olarak not ve yargı kelimeleri reddedilir
  (`"puan"`, `"not"` (tek kelime olarak), `"başarısız"`, `"kötü"`, `"yanlış anlatmışsın"`).
- Sistem istemi ilkeleri: kısa cümle, mecaz yok, emir değil davet, öğrencinin kendi kelimelerinden en az
  birini geri yansıt, cevabı düzeltme yerine soru sor, 5. sınıf düzeyi.
- Girdi: `adim` (öğrencinin güçlü adımlarından biri; yoksa öğrencinin seçtiği adım), `adim_adi`,
  `ilgi_alani`, `metin` (en az 10, en çok 400 karakter). Metin 10 karakterden kısaysa yapay zekâ çağrılmaz,
  "Bir cümle daha yazar mısın?" denir.
- **Yedek:** yeni `data/yedek_provalar.json`, adım başına (M1–M4) üç farklı geri bildirim + soru;
  metnin uzunluğuna göre biri seçilir (kısa metin → ipucu da eklenir).
- Öğrencinin metni loglanmaz, `state`'e yazılmaz; yalnızca sayaç artar.
- "Arkadaşın bunu sorabilir" sorusuna öğrencinin cevabı yapay zekâya **gönderilmez**; sabit ve olumlu bir
  kapanış gösterilir: "Güzel. Arkadaşın sorarsa bunu söyleyebilirsin."

### 5.5 İçerik dosyaları (`backend/data/`)

- `hazirlik_turu.json`: 6–8 adım. Her adım: `id`, `baslik`, `metin` (tek cümle), `hedef` (öğrencinin basacağı
  sahte düğmenin kimliği: `mola`, `devam`, `hazir_cumle`, `emoji`, `sira`, `bitir`).
- `sohbet_kaliplari.json`: 8 durum. Her durum: `id`, `durum` ("Arkadaşın ipucunu paylaştı."), `soru`
  ("Ne dersin?"), `secenekler` (3–4; her biri `metin`, `ise_yarar` (bool), `aciklama` (tek cümle, nazik)).
  En az iki seçenek `ise_yarar: true` olabilir. Durum örnekleri: arkadaşın ipucu paylaştı; anlamadın;
  arkadaşın çok hızlı konuştu; mola vermek istiyorsun; arkadaşın yanlış bir yer seçti; sıra sende ama ne
  diyeceğini bilmiyorsun; arkadaşın sana teşekkür etti; bitirmek istiyorsun.
- `yedek_provalar.json`: yukarıda.
- `scripts/icerik_kontrol.py` bu üç dosyayı da denetler (zorunlu alanlar, her durumda en az bir
  `ise_yarar: true`, yasak ifadeler yok).

### 5.6 API uçları (`/api/prep`)

| Uç | Ne yapar |
|---|---|
| `GET /api/prep/{ogrenci}` | Panel özeti: dört istasyon (durum: `denenmedi` / `denendi`), sayılar, "sıradaki önerim", önerilip önerilmediği (kademeli Aşama 0–1) |
| `GET /api/prep/tour` | Uygulama turu adımları |
| `POST /api/prep/{ogrenci}/tour/complete` | Turu tamamlandı olarak işaretler |
| `POST /api/prep/{ogrenci}/warmup` | Prova arkadaşıyla ısınma oturumu açar; öğrencinin ipuçları dahil görünümü döner |
| `GET /api/prep/warmup/{id}` | Oturum görünümü (doğru cevap ve prova arkadaşının paylaşmadığı ipuçları gizli) |
| `POST /api/prep/warmup/{id}` | Hamle: `{"tur": "ipucu_paylas" \| "hazir_cumle" \| "cevap" \| "mola" \| "devam" \| "ayril", "deger": ...}`; yanıtta prova arkadaşının hamlesi ve `bekle_ms` |
| `GET /api/prep/phrases` | Sohbet kalıbı durumları (`ise_yarar` bilgisi seçimden önce gizli) |
| `POST /api/prep/{ogrenci}/phrases` | `{"durum": id, "secim": index}` → o seçeneğin açıklaması ve işe yarayan diğer seçenekler; sayacı artırır (oturum başına bir kez) |
| `POST /api/prep/{ogrenci}/explain` | `{"adim": "M3", "metin": "..."}` → `{geri_bildirim, arkadasin_sorusu, ipucu, kaynak}` |

Hatalar `409` ve öğrenciye gösterilebilir Türkçe mesajla döner (mevcut `HamleHatasi` deseni).

### 5.7 Arayüz: yeni klasör `frontend/src/hazirlik/`

| Dosya | Sorumluluk |
|---|---|
| `HazirlikSayfasi.tsx` | Sayfa: başlık, bilgisayar arkadaşı açıklaması, ilerleme şeridi, "Sıradaki önerim", dört istasyon kartı; seçilen istasyonu açar |
| `IstasyonKarti.tsx` | Bir istasyonun kartı: ikon, ad, tek cümlelik açıklama, süre, "Dene" düğmesi, denendi işareti |
| `UygulamaTuru.tsx` | Deneme modu: oturum ekranının görsel kopyası, adım adım vurgulanan sahte düğmeler |
| `ProvaIsinmasi.tsx` | Prova arkadaşıyla Yarım harita; `IsinmaOyunu.tsx`'in görsel dilini ve parçalarını kullanır (ipucu listesi, sohbet balonları, hazır cümleler, emoji, ilerleme çubuğu, istasyon seçimi) |
| `SohbetKaliplari.tsx` | Durum kartı, seçenekler, seçim sonrası nazik açıklama, sonraki durum |
| `AnlatmaProvasi.tsx` | Adım seçimi (güçlü adımlar önde), yazı alanı, geri bildirim kartı, "Arkadaşın bunu sorabilir" ve cevap alanı; kaynak etiketi ("Yapay zekâ" / "Hazır geri bildirim") |
| `ProvaArkadasiRozeti.tsx` | Prova arkadaşının sabit görünümü: basit geometrik bir ikon (robot ya da insan yüzü **değil**; örneğin köprü taşı biçiminde bir şekil) ve "bilgisayar programı" açıklaması |

**Yerleşim ve gezinme:**
- `sabitler.ts`: `Sayfa` tipine `"hazirlik"` eklenir.
- `App.tsx`: üst menüye "Hazırlık" (yeni ikon `HazirlikIkon`), mobil alt menüye beşinci öğe "Hazırlık".
  Alt menü 5 öğede 390 px genişlikte taşmamalı; taşarsa "Arkadaşlar" ☰ menüsüne taşınır. Karar verirken
  ekran görüntüsüyle kontrol et.
- Öğrenci kimliği demo için `BEN` (P7). Sayfa üstünde küçük bir öğrenci seçici **yok**.
- Prova arkadaşının yanıtı `bekle_ms` kadar "yazıyor…" göstergesinden sonra görünür; `html.hareketsiz`
  ya da `prefers-reduced-motion` varsa beklemeden görünür. Ses açıksa sıra öğrenciye geçince mevcut
  `siraSesi()` çalar.
- `types.ts` ve `api.ts`: yeni tipler ve `api.hazirlik*` çağrıları.
- Öğretmen tarafı: `ogretmen/OgrenciKarti.tsx` içine `HazirlikOzeti` bölümü (yalnızca sayılar ve tarih).

**Görsel kurallar:** `CLAUDE.md` ve "Tasarım sistemi" bölümündeki renk değişkenleri, yazı tipleri ve
bileşen kuralları. Panelin ana rengi `--gok` (bilgi ve deneme hissi); prova arkadaşının balonları
diğer öğrencininkilerden farklı (açık mavi zemin, kesikli kenar) ki gerçek bir arkadaşla karıştırılmasın.
Tıklanabilir her öğe en az 44 px; hiçbir sayfa yatay taşmaz.

## 6. Uygulama aşamaları ve kabul ölçütleri

Her aşama ayrı commit. Her aşamanın sonunda: `cd backend` → `ruff check .` → `ruff format --check .` →
`pytest -q`; `cd frontend` → `npm run build`; kökte `python scripts/icerik_kontrol.py`.

### A1. İçerik ve durum
- `hazirlik_turu.json`, `sohbet_kaliplari.json`, `yedek_provalar.json` yazılır; içerik denetimi genişletilir.
- `state.HAZIRLIK`, `state.PROVA_OTURUMLARI`, demo geçmişi.
- **Kabul:** içerik denetimi geçer; `reset()` sonrası P7'nin hazırlık sayıları demo değerleridir.

### A2. Prova arkadaşı ve sohbet kalıpları (backend)
- `hazirlik/prova_arkadasi.py`, `kaliplar.py`, `tur.py`, `ilerleme.py`, `router.py` (ilgili uçlar).
- **Kabul (testler, `backend/tests/test_hazirlik.py`):**
  - Prova oturumu öğrencinin temasından oyun açar; prova arkadaşının ipuçları ve doğru cevap görünümde yok.
  - Öğrenci paylaşınca prova arkadaşı tam bir ipucu paylaşır ve sıra öğrenciye döner; hepsini paylaşınca
    "Sen seç" der; hiçbir yanıtta doğru seçeneğin metni geçmez.
  - Yanlış cevap oturumu bitirmez; doğru cevap bitirir ve `isinma` sayacını 1 artırır.
  - Mola ve "bugünlük bitir" çalışır; bitirilen prova sayaca eklenmez.
  - Sohbet kalıbı seçimi açıklamayı döner, `ise_yarar` bilgisi seçimden önce gizlidir.

### A3. Anlatma provası (yapay zekâ + yedek)
- `ai.prova_geri_bildirimi`, `ProvaGeriBildirimi` şeması, yeni yasak kelimeler, `hazirlik/anlatma_provasi.py`, uç.
- **Kabul (testler):**
  - Anahtar yokken yedek döner (`kaynak: "yedek"`), alanlar dolu.
  - `httpx.post` mock'u geçerli JSON dönünce `kaynak: "llm"`; ```` ```json ```` bloğu içindeki yanıt da ayrıştırılır.
  - `httpx.post` `TimeoutException` fırlatınca 8 sn içinde yedeğe döner.
  - Yasak ya da yargılayıcı kelime içeren yanıt reddedilip yedeğe düşer.
  - 10 karakterden kısa metinde yapay zekâ çağrılmaz.
  - Öğrencinin metni `state` içinde hiçbir yerde bulunmaz (testte tüm `state` sözlükleri taranır).

### A4. Kademeli köprüye bağlama
- `gecis.py`: Aşama 0 koşuluna "En az 1 ısınma provası"; docstring tablosu güncellenir.
- `ogrenci_karti.py`: `hazirlik` alanı (yalnızca sayılar ve tarih).
- `demo_kisayolu.py`, `rehber.py` ve mevcut testler yeni koşula göre güncellenir (testler gevşetilmez;
  gerekirse test içinde önce bir prova tamamlanır).
- **Kabul:** Aşama 0'daki öğrenci için prova yapılmadan öneri gelmez, bir prova tamamlanınca (keşif +
  hazırım ile) gelir; öğrenci kartı hazırlık sayılarını gösterir; toplam test sayısı 65'in üzerinde ve hepsi geçer.

### A5. Arayüz
- `frontend/src/hazirlik/` bileşenleri, menü ve mobil alt menü, Keşif ekranı ve "Bugün ne olacak?" bağlantıları,
  Keşfet ana sayfası kartı, öğretmen öğrenci kartında "Hazırlık" bölümü.
- **Kabul (elle ve ekran görüntüsüyle):**
  - Masaüstü 1440 px ve telefon 390 px'te yedi sayfanın ve Hazırlık sayfasının hiçbiri yatay taşmaz
    (`document.documentElement.scrollWidth` görünüm genişliğine eşit).
  - Dört istasyon baştan sona tamamlanabilir; prova arkadaşı her ekranda bilgisayar olarak tanıtılır.
  - Sade görünümde süs ve animasyon yok; hareketi azaltta "yazıyor…" beklemesi yok.
  - Ekranda "otizm" kelimesi yok: `grep -ri "otizm" frontend/src` yalnızca yorum satırı döndürebilir, görünen metin döndürmez.
  - Klavyeyle (Tab, Enter, Space, Esc) dört istasyon da kullanılabilir; odak her zaman görünür.

### A6. Belgeler
- `CLAUDE.md` "Mimari" ve "Demo akışı" bölümlerine Hazırlık köşesi eklenir.
- `backend/README.md`'ye yeni paket ve uçlar.
- Kökteki `README.md` demo akışına isteğe bağlı bir "0. Hazırlık köşesi (30 sn)" adımı.
- **Kabul:** belgeler kodla tutarlı; yeni uçların her biri belgede.

## 7. Demo akışına etkisi (isteğe bağlı 30 saniye)

Sunuma şu kısa adım eklenebilir, ana demo değişmez:

> **0. Hazırlık köşesi (30 sn):** Deniz, arkadaşıyla buluşmadan önce prova arkadaşıyla Yarım harita oynar.
> Ekranda "Prova arkadaşı bir bilgisayar programıdır" yazar. Sonra Birlikte Oyna'da aynı ekranı bu kez
> Ada ile görür: düğmeler ve sıra artık tanıdıktır.

Sunumda vurgulanacak cümle: "Yapay zekâ akranın yerini almıyor; yalnızca ilk buluşmadan önceki provada
var. Sonraki her adımda karşısında gerçek bir sınıf arkadaşı oluyor."

## 8. Yapılmayacaklar (kapsam dışı)

- Prova arkadaşıyla serbest sohbet (açık uçlu yapay zekâ sohbeti). Kullanılmayacak; güvenlik ve yanlış
  bağlanma riski nedeniyle.
- Ses tanıma ya da sesli konuşma.
- Öğrencinin metninin öğretmene gösterilmesi ya da saklanması.
- Duygu, kaygı ya da "hazır olma" düzeyini tahmin eden herhangi bir hesaplama.
- Hazırlık köşesini akran oturumlarının yerine koyan bir akış (örneğin "prova yeterli, akrana gerek yok").

## 9. Claude Code'a verilecek istem

```text
/plan CLAUDE.md'yi ve docs/plan-hazirlik-kosesi.md dosyasını baştan sona oku.
Bu planı A1'den A6'ya sırayla uygula. Başlamadan önce: değiştireceğin ve ekleyeceğin
dosyaları, her aşamanın testlerini ve kabul ölçütlerini listele, onayımı bekle.
Her aşamanın sonunda backend ve frontend kontrollerini çalıştır, sonucu yaz ve ayrı
bir commit at. Bölüm 2'deki kurallardan birini çiğneyecek bir durum çıkarsa dur ve sor.
Mevcut testleri gevşetme; yeni davranışın her parçasına test ekle.
```
