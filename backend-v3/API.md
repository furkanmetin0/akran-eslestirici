# AkraNet API sözleşmesi (frontend için)

Taban adres: `http://127.0.0.1:8001/api` · Canlı belge: `http://127.0.0.1:8001/docs` · CORS açık, doğrudan `fetch` yapılabilir.
Hata biçimi her uçta aynı: `{"detail": "Türkçe açıklama"}`. 404 = bulunamadı, 409 = şu an yapılamaz (sıra arkadaşta, tanıdık olmayan akran…), 422 = geçersiz alan.

## Ekranlara göre uçlar

### Çocuk alanı
| Ekran | Uç | Not |
|---|---|---|
| Tercih profili | `GET /students/{id}`, `PUT /students/{id}/preferences` | `sade_mod`, `yapilandirilmis_sohbet`, `iletisim` (yazili, hazir_cumle, emoji, sozlu), `ilgi_alani` (trenler, uzay, hayvanlar, blok_dunyasi) |
| Duygu check-in | `POST /warmup/checkin` `{"duygu": "iyi"}` | duygu: iyi, sakin, yorgun, endiseli, bilmiyorum. Kimlik almaz, kaydetmez |
| Yol haritası | `GET /warmup/{id}/roadmap` | `harita_adi`, `asamalar[].durum` (tamamlandi, simdiki, kilitli), `duraklar[].acik` |
| Bugün ne olacak? | `GET /warmup/{id}/today` | 4 kare: Kiminle?, Ne yapacağız?, Kaç dakika?, Nasıl biter? + `her_zaman` |
| Aşama 0 provası | `POST /warmup/rehearsal` `{"ogrenci_id","adim","metin"}` | `geri_bildirim.olumlu`, `.oneri`, `.arkadasin_sorabilir`; `kaynak`: llm ya da kural |
| Hazırım düğmesi | `PUT /students/{id}/ready` `{"hazirim": true}` | |
| Önceki aşamaya dön | `PUT /warmup/{id}/stage` `{"asama": 0}` | Yalnızca geri; ileri geçiş öğretmen onayıyla |
| Yarım harita / Uzman istasyonu | `POST /sessions`, `GET /sessions/{oid}?ogrenci={id}`, `POST /sessions/{oid}` | GET saniyede bir yoklanır. Ayrıntı aşağıda |
| Mola | `POST /sessions/{oid}` `{"ogrenci","tur":"mola"}` → `es_karti`; `{"tur":"devam"}` | |

### Öğretmenler
| Ekran | Uç | Not |
|---|---|---|
| Panel ana ekranı | `GET /teacher/overview` | `isi_haritasi`, `sinif_koprusu` (`tas`, `hedef`, `tamamlandi`), `oneriler[]` (`metin`, `dayanak`), `ogrenciler[]` |
| Öneri düğmeleri | `POST /teacher/suggestions/{oneri_id}` `{"karar":"uygula"}` ya da `"yok_say"` | Aşama geçişi uygulanınca aşama +1 |
| Kademeli program ve tanıdık akranlar | `PUT /students/{id}/familiar-peers` `{"aktif": true, "tanidik_akranlar": ["P1","P3"]}` | En fazla 3 akran. Açılınca aşama 0'dan başlar |
| Sınıf eşleşmeleri | `POST /match` `{}` | |
| Sınıf listesi: öğrenci ekle | `POST /teacher/students` `{"ad","ilgi_alani","iletisim","sade_mod"}` → 201 | Yalnızca ad ve tercihler. Skorlar teşhise kadar 0,5. Aynı ad 409 |
| Ad düzelt / sınıftan çıkar | `PATCH /teacher/students/{id}` `{"ad"}`, `DELETE /teacher/students/{id}` | Devam eden oturumdaysa 409. `OGRETMEN_PIN` tanımlıysa üç uç da `X-Ogretmen-Pin` başlığı ister (yoksa 401) |

### Ana sayfa ve ortak
| Uç | Not |
|---|---|
| `GET /class` | Sınıf, adımlar, her öğrencinin `aciklar`, `gucluler` |
| `GET /topic` | Teşhis soruları (cevaplar gizli) |
| `POST /diagnose` | `{"ogrenci_id","cevaplar":{"q1":0}}` |
| `GET /match/rules` | Eşleştirmenin açık kuralları (sunumda gösterilebilir) |
| `GET /warmup/stages`, `GET /warmup/peer-guide`, `GET /warmup/games?tema=trenler` | Sabit içerikler |
| `POST /reset` | Demo başlangıcı. Her provadan önce |
| `GET /health` | Sunucu ayakta mı; `veritabani`: `supabase` ya da `bellek` |

## Oturum akışı

1. `POST /sessions` `{"ogrenci_a":"P7","ogrenci_b":"P1"}` → `id`, `tip` (isinma ya da uzman_istasyonu), `sira`, `odak`.
2. Her panel `GET /sessions/{id}?ogrenci=P7` ile kendi `benim_ipuclarim` listesini ve güncel durumu alır.
3. Hamle: `POST /sessions/{id}` `{"ogrenci":"P7","tur":"...","deger":...}`

| tur | Kim | deger |
|---|---|---|
| `ipucu_paylas` | Sırası olan | ipucu id (`a1`) |
| `hazir_cumle` | Sırası olan | cümle metni |
| `sira_gec` | Sırası olan | yok |
| `aciklama` | Uzman istasyonunda anlatan | açıklama metni |
| `anlama_kontrolu` | Isınmada herkes, uzman istasyonunda öğrenen | seçenek numarası |
| `ipucu_iste` | Uzman istasyonunda öğrenen | yok |
| `mola` / `devam` | Herkes | yok |

Bitiş: `bitti: true`. Isınmada `yeni_istasyon: true`; uzman istasyonunda `kopru_tasi: true` ve `skor_degisimi`. Yanlış cevapta `ipucu_acildi: true` olur, tekrar denenir.

Uzman istasyonunda yanlış cevap ya da `ipucu_iste`, `adim_ipuclari` listesine bir ipucu ekler
(`{"metin","kaynak"}`, kaynak `llm` ya da `kural`, en çok 4). Her ipucu bir öncekinden biraz daha
yol gösterir ve cevabı söylemez. `GEMINI_API_KEY` yoksa ya da Gemini 8 sn'de yanıt vermezse
sorunun kendi ipucu ve adımın kurallı ipuçları kullanılır.

## Örnek: `GET /warmup/P7/today`
```json
{
  "ogrenci": "P7", "asama": 1, "sade_mod": true, "oturum_tipi": "isinma",
  "es": {"id": "P1", "ad": "Ada"}, "sure_dk": 3,
  "kareler": [
    {"baslik": "Kiminle?", "metin": "Ada ile çalışacaksın."},
    {"baslik": "Ne yapacağız?", "metin": "Yarım harita oyunu oynayacaksınız. ..."},
    {"baslik": "Kaç dakika?", "metin": "Yaklaşık 3 dakika."},
    {"baslik": "Nasıl biter?", "metin": "Doğru istasyonu birlikte bulunca biter. ..."}
  ],
  "her_zaman": ["İstediğin an Mola düğmesine basabilirsin. ...", "..."]
}
```
