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

## Kurulum

Gerekenler: Git, Docker Desktop, Python 3.11+, Node.js 22.

```bash
git clone https://github.com/furkanmetin0/akran-eslestirici.git
cd akran-eslestirici
cp .env.example .env
docker compose up --build
```

Windows PowerShell'de `cp` yerine `Copy-Item .env.example .env` kullanın.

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

CI aynı kontrolleri her PR'da `backend`, `icerik` ve `frontend` işleri olarak çalıştırır.

## Ekip ve klasör yapısı

| Kişi | Rol | Sorumluluk |
| --- | --- | --- |
| Kişi 1 | Backend ve eşleştirme mantığı | Mikro-adım veri modeli, BKT, açık-tamamlama eşleştirmesi, oturum akışı, API ve WebSocket, CI |
| Kişi 2 | Yapay zekâ prompt akışı ve içerik | Koçluk yönlendirmeleri, ortak mini görevler, anlama kontrolü, soru bankası, hoca onayı, pilot ve etik |
| Kişi 3 | Frontend, demo akışı ve sunum | Öğrenci ve hoca ekranları, canlı ağ görünümü, demo modu, sunum |

| Klasör | İçerik | Sorumlu |
| --- | --- | --- |
| `backend/app/services/` | Kavrayış modeli, eşleştirme, kart seçimi | Kişi 1 |
| `backend/app/` (diğer) | API, WebSocket, veritabanı | Kişi 1 |
| `ai/simulator/` | Sentetik öğrenci simülatörü (testler ve demo modu için) | Kişi 1 |
| `ai/promptlar/` | Koçluk, mini görev ve anlama kontrolü şablonları | Kişi 2 |
| `icerik/` | Adım grafiği, soru bankası, onaylı köprü kartları | Kişi 2 |
| `frontend/` | Öğrenci, hoca ve demo ekranları (React + Vite + TypeScript) | Kişi 3 |
| `docs/` | Pilot protokolü, analiz planı, rıza formu | Kişi 2 |

`ai/promptlar/` klasörü henüz yok; Kişi 2'nin ilk PR'ıyla eklenecek.

## Ekip içi sözleşmeler

Bu arayüzler değişecekse önce ekipte konuşulur.

- **Eşleştirme çekirdeği:** `kavrayis_guncelle(cevaplar, adimlar, on_kosullar) -> harita` ve `eslestir(harita, yontem, esik, tohum) -> EslestirmeSonucu`
- **Köprü kartı:** Her adım çifti için `icerik/kartlar/<k>__<m>.yaml`. Sistem yalnızca `onayli: true` olan kartları atar.
- **API:** `/api/saglik`, `/api/eslestir`, `/ws/oturum/{kod}`

## Çalışma kuralları

- `main` dalına doğrudan commit atılmaz. Her iş için dal açılır: `ozellik/...`, `duzeltme/...`, `icerik/...`, `belge/...`.
- Her PR'ı en az bir ekip arkadaşı onaylar. CI geçmeden PR birleştirilmez, birleştirme "Squash and merge" ile yapılır.
- İnceleme düzeni: Kişi 1'in kodunu Kişi 3, Kişi 3'ün kodunu Kişi 1, Kişi 2'nin prompt ve içerik PR'larını Kişi 1 inceler.
- `.env` dosyası ve öğrenci verisi **asla** repoya girmez.

## Lisans

MIT. Ayrıntılar için `LICENSE` dosyasına bakın.
