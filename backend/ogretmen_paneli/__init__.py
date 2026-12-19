"""Öğretmen paneli: öğrenci kartı ve kademeli program yönetimi.

- ogrenci_karti.py  Bir tık arkadaki öğrenci kartı (skor eğilimi, katılım, aşama, ikili geçmişi)
- kademeli.py       Programa alma/çıkarma, tanıdık akran grubu, aşamayı ileri/geri alma
- router.py         /api/teacher/students/... uçları

Panel tüm öğrenciler için aynıdır; ayrı bir "otizm" bölümü yoktur. Sistemde tanı
tutulmaz: kademeli program yalnızca "kademeli program: evet, aşama 1" olarak durur.
"""
