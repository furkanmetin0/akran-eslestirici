# Akran Eşleştirici: Anlatım Açığı ve Mikro-Eşleşme Ağı

Aynı konu üzerinde çalışan üniversite öğrencilerinden kimin hangi mikro adımda takıldığını ve kimin o adımı net kavradığını çıkarır. Ardından birbirinin eksik parçasını tamamlayan kısa eşleşmeler ve ortak mini görevler kurar. Her öğrenci bir adımda anlatıcı, başka bir adımda dinleyicidir.

Yapay zekâ cevabı vermez. Sınıftaki bilgiyi doğru kişiler arasında dolaştırır ve anlatımı yönlendirir.

## Nasıl çalışır?

1. **Teşhis ve adım haritası:** Konu 4–5 mikro adıma bölünür. Öğrenciler QR koduyla katılır ve adım etiketli 12–15 soruluk kısa bir test çözer. `kavrayis.py`, Bayes Bilgi İzleme (BKT) ile her öğrenci için adım düzeyinde kavrayış haritası çıkarır.
2. **Açık-tamamlama eşleştirmesi:** `eslestirme.py`, her çift için iki yönlü tamamlayıcılık puanını hesaplar ve sınıfı maksimum ağırlıklı eşleştirmeyle ikililere ayırır. Karşılıklı eşleşme bulunamayan öğrenciler üçlü gruba ya da asistan masasına yönlendirilir.
3. **"Köprü & Görev" kartı:** Her ikili hoca onaylı bir kart alır:
   - Her anlatıcıya bir **koçluk yönlendirmesi**. Örnek: "Arkadaşına bu adımı formülü okumadan, kendi cümlelerinle 3 cümlede nasıl anlatırsın?"
   - İkisinin 1 dakikada birlikte çözeceği **ortak mini görev**
   - Eşleşmeden sonra partnerin anlattığı adımdan 1–2 soruluk **anlama kontrolü**
4. **Canlı ağ görünümü:** Sınıf ekranında her öğrenci bir düğümdür. Oklar, kimin kime hangi adımı anlattığını gösterir.

Ders içi bir oturum yaklaşık 30 dakika sürer: 8 dk teşhis testi, 2+2 dk karşılıklı anlatım, 1 dk mini görev, 1 dk anlama kontrolü, 8 dk son test ve anket.

Tamamlayıcılık puanı (p: öğrencinin adımı kavrama olasılığı):

```
T(A,B) = min( max_k pA_k · (1 − pB_k),  max_m pB_m · (1 − pA_m) )
```

Puan, iki öğretme yönünden zayıf olanına eşittir. Bu yüzden yalnızca iki yönlü alışveriş yapabilecek çiftler yüksek puan alır.

### Demo modu

Tek laptopla yapılan sunum için iki öğrencinin telefon görünümü tek ekranda yan yana durur. Sınıfın geri kalanı `ai/simulator/` içindeki sanal öğrencilerden gelir. Teşhis testi bitince ısı haritası dolar, ağda eşleşme okları belirir ve iki telefona aynı anda köprü kartı düşer.

## Etki nasıl ölçülür?

Pilotta öğrenciler rastgele üç kola ayrılır: **açık-tamamlama**, **rastgele** ve **güçlü-zayıf** eşleşme. Ana metrik, eşleşmede hedeflenen adımlardaki normalize öğrenme kazancıdır. Ek metrikler: iki yönlü kazanç oranı, anlama kontrolü doğruluğu, kapsama ve memnuniyet. Ayrıntılar `docs/pilot_protokolu.md` dosyasında.

> Simülatörün ürettiği sonuçlar sentetik veridir ve kanıt yerine geçmez. Kanıt, pilot verisinden gelecek.

## Çalıştırma

Gerekenler: Git, Python 3.11+, Node.js 22. Docker isteğe bağlı.

**Terminal 1: Backend** (Windows PowerShell)
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
uvicorn main:app --reload
```
Mac/Linux'ta etkinleştirme: `source .venv/bin/activate`. API belgesi: http://localhost:8000/docs

**Terminal 2: Frontend**
```powershell
cd frontend
npm install
npm run dev
```
Arayüz: http://localhost:5173

Docker kuruluysa ikisini birden başlatmak için: `Copy-Item .env.example .env` ve `docker compose up --build`.

Kısayol (Windows): ana klasörde `.\baslat.ps1` ikisini ayrı pencerelerde açar.

### İki cihazdan oynamak (aynı Wi-Fi)
```powershell
.\baslat.ps1 -Ag
```
Arayüzü derler ve her şeyi tek porttan (8000) ağa açar. Ekranda yazan `http://192.168.x.x:8000` adresini
telefonlarda açın. Windows Güvenlik Duvarı Python için izin sorarsa "Özel ağ"a izin verin. Okul ağı cihazları
birbirinden ayırıyorsa telefondan hotspot açın. Elle: `cd frontend` → `npm run build`, sonra `cd backend` →
`uvicorn main:app --host 0.0.0.0 --port 8000`.

### Çevrimiçi yayın (Render, Railway ya da tünel)
Uygulama tek servis olarak yayınlanır: `backend/Dockerfile` önce arayüzü derler, sonra backend onu sunar.
Durum bellekte tutulduğu için **tek örnek olarak çalıştırılmalı** (ölçekleme kapalı, 1 instance); yeniden
başlayınca demo verisi başa döner.
1. Render ya da Railway'de yeni bir web servisi açın, bu repoyu bağlayın, Dockerfile yolu `backend/Dockerfile`,
   bağlam (context) ana klasör.
2. Ortam değişkenleri: `GIRIS_ZORUNLU=1`, `OGRETMEN_PIN=<kendi PIN'iniz>`, isteğe bağlı `LLM_API_KEY`.
   Port platformdan `PORT` olarak gelir. Arayüz aynı adresten sunulduğu için `IZINLI_ADRESLER` gerekmez.
3. Instance sayısını 1'de bırakın.

Hızlı deneme için tünel: `.\baslat.ps1 -Ag` çalışırken `cloudflared tunnel --url http://localhost:8000`.
Verilen `https://...trycloudflare.com` adresi her yerden açılır; tünel açıkken `.env`'de `GIRIS_ZORUNLU=1` olsun.
Yerelde aynı imajı denemek için: `docker build -f backend/Dockerfile -t kopruacik .` ve
`docker run -p 8000:8000 --env-file .env kopruacik`.

### Yapay zekâ (isteğe bağlı)
Köprü kartlarını canlı üretmek için repo kökünde `.env` dosyası oluşturun (`.env.example`'dan kopyalayın) ve `LLM_API_KEY` alanını doldurun. `LLM_PROVIDER` için `anthropic` (varsayılan) ya da `openai` yazılabilir. Anahtar yoksa, yanıt 8 saniyeyi aşarsa ya da geçersizse uygulama kendiliğinden önceden hazırlanmış kartları kullanır; üst çubukta "Hazır kartlarla çalışıyor" yazar.

### Giriş
Uygulama bir giriş ekranıyla açılır. Gerçek hesap, e-posta ya da parola yoktur; her şey bellekte kalır.
- **Özel birey girişi** (adım adım) ve **Öğrenci girişi** (tek ekran): sınıf kodu `KOPRU5` → listeden ad → resimli şifre.
  Deniz'in resimli şifresi: **Güneş, Ağaç, Balık**. Diğer demo şifreleri `backend/data/giris.json` dosyasında.
- **Öğretmen girişi** (sayfanın altındaki küçük bağlantı): PIN `.env`'deki `OGRETMEN_PIN`; yoksa `1234`.
- Geliştirmede (ya da adrese `?demo=1` eklenince) "Demo: Deniz olarak gir" düğmesi görünür.
- Giriş her sekmede ayrıdır: iki sekme ya da iki cihaz iki ayrı öğrenci olabilir.
- `GIRIS_ZORUNLU=1` ile backend token'sız isteği reddeder; varsayılan demo modunda eski davranış sürer
  (ayrıntı `backend/README.md`).

### Demo akışı (3 dakika)
Öğretmen olarak girin (PIN). Her provadan önce profil menüsündeki **Demoyu baştan al** düğmesine basın.
İki öğrencinin ekranı yan yana yalnızca öğretmende görünür ("İzleme / demo görünümü").
0. *(İsteğe bağlı, 30 sn)* **Hazırlık:** Deniz prova arkadaşıyla bir ısınma provası oynar. Her ekranda prova arkadaşının bir bilgisayar programı olduğu yazar; öğretmen kartında yalnızca sayılar görünür.
1. **Keşfet → Hemen keşfet (Birlikte Oyna):** Deniz (solda, sade görünüm) ve Ada (sağda) tercihlerini görür, "Bugün ne yapacağımızı göster" ile planı açar, ikisi de "Hazırım, başlayalım" der.
2. **Isınma oyunu:** İpuçlarını sırayla paylaşıp doğru istasyonu (Çınar İstasyonu) birlikte seçerler. Deniz başarı kartındaki **Hazırım** düğmesine basar (öneri ancak öğrenci hazır olduğunu söyleyince gelir).
3. **Öğretmen** sekmesi (ana menüde; telefonda ☰ menüsünde) ya da Birlikte Oyna'daki öğretmen kartı: "Deniz Aşama 2'ye geçmeye hazır olabilir" önerisinde **Uygula**. Öğrenciler tablosunda Deniz'in adına tıklayınca öğrenci kartı açılır (aşama, tanıdık akran grubu, ikili geçmişi).
4. **Birlikte Oyna → Sonraki oturumu hazırla:** Uzman istasyonu. Deniz açıklamasını yazar; ikisi birlikte ortak görevi çözer; Ada soruyu cevaplar (doğrusu 2/5).
5. **Sınıf köprüsü** tamamlanır.

### İki telefonla demo
`.\baslat.ps1 -Ag` ile başlatın. Bilgisayarda öğretmen olarak girin; iki telefonda adresi açıp biri Deniz
(Özel birey girişi), öteki Ada (Öğrenci girişi) olarak girsin.
1. İkisi de Birlikte Oyna'da **Oyuna hazırım** der. Davet kartında arkadaşın adı, oyun ve adım sayısı görünür;
   ikisi de **Başlayalım** deyince oyun açılır. Öğretmen dilerse kendisi eşleştirir ya da 4 haneli kod verir.
2. Her telefon yalnızca kendi ipuçlarını görür; sıra geçince "Sıra sende" yazar. Hazır cümle ve emoji gönderilir.
3. Bir telefonun Wi-Fi'si kapanırsa ötekinde "Ada şu an bağlı değil… Oyun kaldığı yerde duruyor." yazar; öğretmen
   tablosunda "Duraklatıldı" görünür. Bağlantı dönünce oyun kaldığı yerden sürer.

## Testler ve kontroller

```bash
cd backend && pytest && ruff check . && ruff format --check .
python scripts/icerik_kontrol.py          # repo kökünden
python ai/simulator/simulator.py          # eşleştirme yöntemlerini sentetik öğrencilerle karşılaştırır
cd frontend && npm run build
```

`pytest` canlı katmanı da sınar (`tests/test_canli.py`: davet, kod, duraklatma, gizli bilgi). CI aynı kontrolleri her PR'da `backend`, `icerik` ve `frontend` işleri olarak çalıştırır.

## Ekip ve klasör yapısı

| Kişi | Rol | Sorumluluk |
| --- | --- | --- |
| Kişi 1 | Backend ve eşleştirme mantığı | Mikro-adım veri modeli, BKT, açık-tamamlama eşleştirmesi, oturum akışı, API ve WebSocket, CI |
| Kişi 2 | Yapay zekâ prompt akışı ve içerik | Koçluk yönlendirmeleri, ortak mini görevler, anlama kontrolü, soru bankası, hoca onayı, pilot ve etik |
| Kişi 3 | Frontend, demo akışı ve sunum | Öğrenci ve hoca ekranları, canlı ağ görünümü, demo modu, sunum |

| Klasör | İçerik | Sorumlu |
| --- | --- | --- |
| `backend/` | API (`main.py`), eşleştirme (`engine.py`), oturumlar (`oturum.py`), köprü kartı ve LLM (`ai.py`), öğretmen önerileri (`ogretmen.py`), demo verisi (`data/`) | Kişi 1, Kişi 2 |
| `backend/app/` | İlk iskelet (BKT, eski eşleştirme); yeni API kullanmıyor, yol haritası için duruyor | Kişi 1 |
| `ai/simulator/` | Sentetik öğrenci simülatörü (testler ve demo modu için) | Kişi 1 |
| `icerik/` | Adım grafiği, soru bankası, onaylı köprü kartları | Kişi 2 |
| `frontend/` | Keşfet ana sayfası, Birlikte Oyna (demo modu), Hazırlık köşesi, Etkinlikler, Arkadaşlarım, Profil, öğretmen paneli, kısa teşhis; masaüstü ve mobil düzen (React + Vite + TypeScript) | Kişi 3 |
| `docs/` | Pilot protokolü, analiz planı, rıza formu | Kişi 2 |

LLM prompt'u şimdilik `backend/ai.py` içinde (`SISTEM_PROMPTU`); Kişi 2 buradan düzenler.

## Ekip içi sözleşmeler

Bu arayüzler değişecekse önce ekipte konuşulur.

- **Eşleştirme çekirdeği:** `kavrayis_guncelle(cevaplar, adimlar, on_kosullar) -> harita` ve `eslestir(harita, yontem, esik, tohum) -> EslestirmeSonucu`
- **Köprü kartı:** Her adım çifti için `icerik/kartlar/<k>__<m>.yaml`. Sistem yalnızca `onayli: true` olan kartları atar.
- **API:** uçların tam listesi `backend/README.md` dosyasında ve çalışan sunucuda http://localhost:8000/docs adresinde

## Çalışma kuralları

- `main` dalına doğrudan commit atılmaz. Her iş için dal açılır: `ozellik/...`, `duzeltme/...`, `icerik/...`, `belge/...`.
- Her PR'ı en az bir ekip arkadaşı onaylar. CI geçmeden PR birleştirilmez, birleştirme "Squash and merge" ile yapılır.
- İnceleme düzeni: Kişi 1'in kodunu Kişi 3, Kişi 3'ün kodunu Kişi 1, Kişi 2'nin prompt ve içerik PR'larını Kişi 1 inceler.
- `.env` dosyası ve öğrenci verisi **asla** repoya girmez.

## Lisans

MIT. Ayrıntılar için `LICENSE` dosyasına bakın.
