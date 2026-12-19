"""Aşama 0: Keşif.

Öğrenci henüz akranla eşleşmez. Akışı ve ekranı tanır: kendi dünyasındaki yol
haritasını ve dört karelik "Bugün ne olacak?" hikayesini görür. Hazır olduğunda
"Keşfi tamamladım" ve "Hazırım" der; öğretmene Aşama 1 önerisi düşer.

Aşama 0'daki yapay zekâ provası (güçlü adımı yapay zekâya anlatma) bu sürümde yoktur;
sunumda yol haritası olarak anlatılır.
"""

import state

from .tercihler import TEMA_ADLARI

# Temaya göre yer adları: hikaye öğrencinin seçtiği dünyada anlatılır.
YER = {
    "trenler": ("istasyon", "tren hattı"),
    "uzay": ("gezegen", "uzay yolu"),
    "hayvanlar": ("orman", "hayvan patikası"),
    "blok_dunyasi": ("kule", "blok yolu"),
}


def hikaye(ogrenci_id):
    o = state.SINIF[ogrenci_id]
    tema = o["tercih_profili"]["ilgi_alani"]
    yer, yol = YER[tema]
    tanidik = [state.SINIF[t]["ad"] for t in o["kademeli_program"].get("tanidik_akranlar", [])]
    arkadas = " ya da ".join(tanidik) if tanidik else "tanıdığın bir arkadaşın"
    kareler = [
        {
            "no": 1,
            "ikon": "tercih",
            "baslik": "Önce sen seçersin",
            "metin": (
                "Ekranını, konuşma biçimini ve dünyanı seçersin. İstediğin an değiştirebilirsin."
            ),
        },
        {
            "no": 2,
            "ikon": "arkadas",
            "baslik": "Sonra kısa bir oyun",
            "metin": (
                f"{arkadas} ile 3 dakikalık bir oyun oynarsınız. İkinizde de yarım bir harita olur."
            ),
        },
        {
            "no": 3,
            "ikon": "mola",
            "baslik": "Mola her zaman var",
            "metin": 'Ara vermek istersen "Mola ver" düğmesine basarsın. Açıklama yapman gerekmez.',
        },
        {
            "no": 4,
            "ikon": "harita",
            "baslik": "Yeni bir durak açılır",
            "metin": (
                f"Oyun bitince {yol} üzerinde yeni bir {yer} açılır. Herkes kendi hızında ilerler."
            ),
        },
    ]
    k = o["katilim"]
    return {
        "ogrenci": ogrenci_id,
        "tema": TEMA_ADLARI[tema],
        "kareler": kareler,
        "kesif_tamam": bool(k.get("kesif_tamam")),
        "hazirim": bool(k.get("hazirim")),
        "sonraki": "Öğretmenin hazır olduğunu görünce ilk oyun açılır.",
    }


def tamamla(ogrenci_id):
    state.SINIF[ogrenci_id]["katilim"]["kesif_tamam"] = True
    return hikaye(ogrenci_id)
