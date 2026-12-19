"""Birlikte Oyna modüllerinin paylaştığı küçük yardımcılar."""

from datetime import datetime


class HamleHatasi(Exception):
    """Kurala uymayan hamle. API bunu 409 olarak döner; mesaj öğrenciye gösterilebilir."""


def diger(oturum, ogrenci):
    """Oturumdaki öteki öğrenci."""
    a, b = oturum["ogrenciler"]
    return b if ogrenci == a else a


def ikili_anahtari(a, b):
    """Sıradan bağımsız ikili kimliği: "P1-P7"."""
    return "-".join(sorted((a, b)))


def secim_numarasi(deger):
    """Seçenek cevabını tamsayıya çevirir."""
    try:
        return int(deger)
    except (TypeError, ValueError) as e:
        raise HamleHatasi("Cevap bir seçenek numarası olmalı") from e


def sure_saniye(baslangic):
    """ISO zaman damgasından bu yana geçen saniye."""
    return max(0, int((datetime.now() - datetime.fromisoformat(baslangic)).total_seconds()))


def sira_gec(oturum, ogrenci):
    """Sırayı arkadaşa verir ve adım sayacını ilerletir."""
    oturum["sira"] = diger(oturum, ogrenci)
    oturum["adim_no"] += 1
