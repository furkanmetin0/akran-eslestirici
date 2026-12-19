"""Açık WebSocket bağlantıları.

Her bağlantının bir "gözcüsü" vardır (ws.py): öğrencinin durumunu hesaplar ve değişeni gönderir.
Başka bir iş parçacığından (REST uçları) ya da başka bir bağlantıdan gelen değişiklikte gözcü
dürtülür; böylece mesajlar tek yoldan ve her öğrenciye kendi görünümüyle gider.
"""

import asyncio


class Baglanti:
    def __init__(self, ws, ogrenci_id=None):
        self.ws = ws
        self.ogrenci_id = ogrenci_id  # None: öğretmen izleyicisi
        self.dongu = asyncio.get_running_loop()
        self.uyan = asyncio.Event()
        self.kilit = asyncio.Lock()
        self.son: dict = {}  # gözcünün son gönderdikleri (fark için)

    def durt(self):
        try:
            self.dongu.call_soon_threadsafe(self.uyan.set)
        except RuntimeError:
            pass  # bağlantının döngüsü kapandı


class BaglantiYoneticisi:
    def __init__(self):
        self.ogrenciler: dict[str, set] = {}
        self.ogretmenler: set = set()

    def baglan(self, b):
        if b.ogrenci_id:
            self.ogrenciler.setdefault(b.ogrenci_id, set()).add(b)
        else:
            self.ogretmenler.add(b)

    def kop(self, b):
        if b.ogrenci_id:
            kume = self.ogrenciler.get(b.ogrenci_id, set())
            kume.discard(b)
            if not kume:
                self.ogrenciler.pop(b.ogrenci_id, None)
        else:
            self.ogretmenler.discard(b)

    def bagli_mi(self, ogrenci_id):
        return bool(self.ogrenciler.get(ogrenci_id))

    async def gonder(self, b, mesaj):
        async with b.kilit:
            await b.ws.send_json(mesaj)

    def ogrenciye_gonder(self, ogrenci_id):
        """Öğrencinin bütün bağlantılarını dürter; gözcü güncel durumu gönderir."""
        for b in list(self.ogrenciler.get(ogrenci_id, ())):
            b.durt()

    def oturuma_yayinla(self, oturum):
        """Oturumdaki her katılımcıya kendi görünümü gider (gözcü ogrenci_gorunumu kullanır)."""
        for i in oturum["ogrenciler"]:
            self.ogrenciye_gonder(i)
        self.ogretmenlere_yayinla()

    def ogretmenlere_yayinla(self):
        for b in list(self.ogretmenler):
            b.durt()

    def herkesi_durt(self):
        for kume in list(self.ogrenciler.values()):
            for b in list(kume):
                b.durt()
        self.ogretmenlere_yayinla()


yonetici = BaglantiYoneticisi()
