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
| `data/isinma_oyunlari.json` | Yarım harita oyunları (tren, uzay). Kişi 2 günceller |
| `data/yedek_kartlar.json` | LLM yanıt vermezse kullanılan köprü kartları (Deniz–Ada M3 + her adım için bir genel kart) |
| `engine.py` | Skor, açık/güçlü, tanıdık akran kuralı, anlatıcı bonusu, sınıf eşleştirmesi |
| `oturum.py` | Ortak oturumlar: sıra, ipucu, açıklama, anlama kontrolü, mola, köprü taşı |
| `ai.py` | Köprü kartı: `llm_kart` (Kişi 2 bağlar), 8 sn zaman aşımı, Pydantic şeması, yedek kart |
| `ogretmen.py` | Isı haritası, sınıf köprüsü, kural tabanlı öneriler, Uygula / Yok say |
| `state.py`, `models.py`, `main.py` | Bellekteki durum, giriş modelleri, API uçları |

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
| `POST /api/teacher/suggestions/{id}` | `{"karar":"uygula"}` ya da `{"karar":"yok_say"}` |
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
