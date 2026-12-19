"""Hazırlık köşesi: akranla eşleşmeden önce baskısız alıştırma.

Panel herkese açıktır; kademeli programdaki öğrenciye (Aşama 0-1) önerilir. Dört istasyon:

1. tur.py               Uygulamayı tanı: oturum ekranının sonuçsuz deneme modu
2. prova_arkadasi.py    Isınma provası: "Yarım harita" kurallı bir bilgisayar programıyla
3. kaliplar.py          Sohbet kalıpları: kısa durumlarda ne denebileceği
4. anlatma_provasi.py   Anlatma provası: güçlü adımı yazıp yapay zekâdan kısa geri bildirim almak

Yardımcılar:
- ilerleme.py   Öğrenci başına sayılar ve tarih, panel özeti, "sıradaki önerim"
- router.py     /api/prep altındaki uçlar

Kurallar: prova arkadaşı kendini her ekranda bilgisayar programı olarak tanıtır; not, puan
ve doğru/yanlış sayacı yoktur; öğrencinin yazdığı serbest metin saklanmaz ve loglanmaz;
yapay zekâ yalnızca anlatma provasında ve her zaman yedekli kullanılır; her istasyon atlanabilir.
"""
