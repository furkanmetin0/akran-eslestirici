"""Birlikte Oyna: iki öğrencinin ortak oturum akışı.

Akış beş adımdan oluşur; her adımın kendi modülü vardır:

1. tercihler.py         Öğrencinin tercihleri ve "Bugün ne olacak?" planı
2. isinma.py            Aşama 1 ısınma oyunu: Yarım harita
3. ogretmen_karari.py   Öğretmenin aşama geçişi kararı (kayıt ve geri alma)
4. uzman_istasyonu.py   Biri anlatır, biri öğrenir; ortak görev ve anlama kontrolü
5. sinif_koprusu.py     Başarılı oturumların sınıfın ortak köprüsüne eklenen taşları

Yardımcılar:
- oturum.py   Oturumu açar, hamleyi doğru adımın modülüne yönlendirir, cevapları gizler
- akis.py     Bir öğrencinin şu an beş adımın hangisinde olduğunu hesaplar
- router.py   /api/play altındaki uçlar
- ortak.py    Ortak hata sınıfı ve küçük yardımcılar
"""
