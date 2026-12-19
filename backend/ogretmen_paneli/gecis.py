"""Aşama geçiş kuralları: kademeli köprünün tek kaynağı.

Bir sonraki aşamaya geçmek için üç şey birlikte gerekir: bu dosyadaki açık kuralların
sağlanması (sistemin önerisi), öğretmenin onayı ve öğrencinin kendi "Hazırım"ı.

| Aşama          | Öneri için koşullar                                         |
|----------------|-------------------------------------------------------------|
| 0 Keşif        | Keşif tamamlandı + en az 1 ısınma provası + "Hazırım"       |
| 1 Isınma       | Bu aşamada en az 3 oturum + en çok 1 mola + "Hazırım"       |
| 2 Ders köprüsü | Bu aşamada en az 1 uzman istasyonu + en az 1 anlatma provası + "Hazırım" |
| 3 Sınıfa katılım | Son aşama, öneri yok                                      |

Sayılar öğrencinin tüm geçmişinden değil, içinde bulunduğu aşamanın başından itibaren
hesaplanır: aşama değişince sayaç sıfırlanır. Böylece Aşama 1'deki oturumlar Aşama 2'nin
önerisini tetiklemez, önceki aşamaya dönen öğrenci de temiz bir sayfayla başlar.
Aşama 2'deki "en az 1 uzman istasyonu", önerinin gösterebileceği bir veriye dayanması içindir.

Aşama 0'daki ısınma provası Hazırlık köşesinde prova arkadaşıyla oynanır (hazirlik/).
Bu sayı aşamaya göre sıfırlanmaz: provayı bir kez yapmış öğrenci Aşama 0'a dönerse koşul
sağlanmış sayılır. Aşama 1'de Hazırlık köşesi açık kalır ama koşullara sayılmaz.

Aşama 2'deki anlatma provası da Hazırlık köşesindedir (yapay zekâ geri bildirimli, yedekli).
Yapay zekâ yalnızca provada geri bildirim verir; öneriyi bu dosyadaki sayılar belirler.
Sınıfa açılma kartı ve ilk yeni arkadaş seçimi sinifa_acilma.py'dedir.
"""

import state
from hazirlik import ilerleme as hazirlik_ilerleme

ISINMA_EN_AZ_OTURUM = 3
ISINMA_EN_COK_MOLA = 1
KOPRU_EN_AZ_OTURUM = 1
HAZIRLIK_EN_AZ_ISINMA_PROVASI = 1
ANLATMA_EN_AZ_PROVA = 1


def asama_oturumlari(ogrenci_id):
    """Öğrencinin içinde bulunduğu aşamada biten oturumları (state.GECMIS kayıtları)."""
    kp = state.SINIF[ogrenci_id]["kademeli_program"]
    bas = kp.get("asama_baslangic", 0)
    return [k for k in state.GECMIS[bas:] if ogrenci_id in k["ogrenciler"]]


def sayilar(ogrenci_id):
    """Bu aşamadaki tamamlanan oturum, mola ve erken ayrılma sayıları."""
    kayitlar = asama_oturumlari(ogrenci_id)
    return {
        "oturum": sum(1 for k in kayitlar if k["basarili"]),
        "mola": sum(k["molalar"].get(ogrenci_id, 0) for k in kayitlar),
        "erken_ayrilma": sum(1 for k in kayitlar if k["ayrilan"] == ogrenci_id),
    }


def _kosul(ad, deger, tamam):
    return {"ad": ad, "deger": str(deger), "tamam": bool(tamam)}


def _evet(x):
    return "Evet" if x else "Hayır"


def kosullar(ogrenci_id):
    """Öğrencinin şu anki aşamasından bir sonrakine geçiş koşulları; her biri verisiyle birlikte."""
    o = state.SINIF[ogrenci_id]
    kp, k = o["kademeli_program"], o["katilim"]
    aktif = bool(kp.get("aktif"))
    liste = [_kosul("Kademeli programda", _evet(aktif), aktif)]
    if not aktif:
        return liste
    asama = kp["asama"]
    s = sayilar(ogrenci_id)
    if asama == 0:
        tamam = k.get("kesif_tamam")
        prova = hazirlik_ilerleme.sayilar(ogrenci_id)["isinma"]
        liste += [
            _kosul("Keşif ekranı tamamlandı", _evet(tamam), tamam),
            _kosul(
                f"En az {HAZIRLIK_EN_AZ_ISINMA_PROVASI} ısınma provası",
                prova,
                prova >= HAZIRLIK_EN_AZ_ISINMA_PROVASI,
            ),
        ]
    elif asama == 1:
        liste += [
            _kosul(
                f"Tamamlanan oturum (en az {ISINMA_EN_AZ_OTURUM})",
                s["oturum"],
                s["oturum"] >= ISINMA_EN_AZ_OTURUM,
            ),
            _kosul(
                f"Mola sayısı (en çok {ISINMA_EN_COK_MOLA})",
                s["mola"],
                s["mola"] <= ISINMA_EN_COK_MOLA,
            ),
        ]
    elif asama == 2:
        anlatma = hazirlik_ilerleme.sayilar(ogrenci_id)["anlatma"]
        liste += [
            _kosul(
                f"Uzman istasyonu (en az {KOPRU_EN_AZ_OTURUM})",
                s["oturum"],
                s["oturum"] >= KOPRU_EN_AZ_OTURUM,
            ),
            _kosul(
                f"En az {ANLATMA_EN_AZ_PROVA} anlatma provası",
                anlatma,
                anlatma >= ANLATMA_EN_AZ_PROVA,
            ),
        ]
    else:
        liste.append(_kosul("Son aşama", "Sınıfa katılım", False))
        return liste
    hazir = k.get("hazirim")
    liste.append(_kosul('Öğrenci "hazırım" dedi', _evet(hazir), hazir))
    return liste


def hazir_mi(ogrenci_id):
    """Öneri için bütün koşullar sağlandı mı?"""
    return all(x["tamam"] for x in kosullar(ogrenci_id))


def dayanak(ogrenci_id):
    """Önerinin dayandığı veri, öğretmene gösterilecek tek satır."""
    kp = state.SINIF[ogrenci_id]["kademeli_program"]
    s = sayilar(ogrenci_id)
    if kp["asama"] == 0:
        prova = hazirlik_ilerleme.sayilar(ogrenci_id)["isinma"]
        return f'Keşif ekranını tamamladı; {prova} ısınma provası; öğrenci "hazırım" dedi'
    if kp["asama"] == 1:
        return f'Bu aşamada {s["oturum"]} oturum, {s["mola"]} mola; öğrenci "hazırım" dedi'
    anlatma = hazirlik_ilerleme.sayilar(ogrenci_id)["anlatma"]
    return (
        f"Bu aşamada {s['oturum']} uzman istasyonu; {anlatma} anlatma provası; "
        'öğrenci "hazırım" dedi'
    )
