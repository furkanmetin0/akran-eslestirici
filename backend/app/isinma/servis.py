"""Isınma ve alıştırma: dört aşamalı köprü, yol haritası, "Bugün ne olacak?" kartı, check-in, prova.

Tasarım ilkeleri: öngörülebilir akış, sade ve mecazsız dil, kaybetmek yok, mola her zaman açık.
Tanı ya da duygu bilgisi tutulmaz.
"""

from app.cekirdek import durum
from app.eslestirme import motor
from app.yapay_zeka import prova

ASAMALAR = [
    {
        "no": 0,
        "ad": "Keşif",
        "amac": "Akışı ve ekranı tanımak",
        "ne_yaparsin": "Yol haritanı görürsün. Güçlü olduğun adımı yazarak prova edersin.",
        "akran": "Yok",
        "sure": "3-5 dakika",
    },
    {
        "no": 1,
        "ad": "Isınma",
        "amac": "Akranla ilk olumlu deneyim",
        "ne_yaparsin": "Tanıdık bir arkadaşınla Yarım harita oyununu oynarsın.",
        "akran": "Tanıdık akran",
        "sure": "2-3 dakika",
    },
    {
        "no": 2,
        "ad": "Ders köprüsü",
        "amac": "Akranla ders alışverişine başlamak",
        "ne_yaparsin": "Güçlü adımında arkadaşına anlatırsın ya da onu dinlersin.",
        "akran": "Tanıdık akran grubu",
        "sure": "5 dakika",
    },
    {
        "no": 3,
        "ad": "Sınıfa katılım",
        "amac": "Sınıfın olağan akışına katılmak",
        "ne_yaparsin": "Sınıftaki farklı arkadaşlarınla öğrenir ve öğretirsin.",
        "akran": "Sınıftaki herkes",
        "sure": "Ders içi",
    },
]

TEMALAR = {
    "trenler": {"harita": "Tren hattı", "durak": "İstasyon", "nesne": "istasyonu"},
    "uzay": {"harita": "Uzay yolculuğu", "durak": "Gezegen", "nesne": "gezegeni"},
    "hayvanlar": {"harita": "Hayvan parkı", "durak": "Durak", "nesne": "durağı"},
    "blok_dunyasi": {"harita": "Blok dünyası", "durak": "Blok", "nesne": "bloğu"},
}

HER_ZAMAN = [
    "İstediğin an Mola düğmesine basabilirsin. Açıklama yapman gerekmez.",
    "Yazarak, hazır cümlelerle ya da emojiyle iletişim kurabilirsin.",
    "Önceki aşamaya dönmek her zaman serbesttir.",
]

AKRAN_REHBERI = {
    "baslik": "İyi anlatıcı, iyi dinleyici",
    "kimler_icin": "Sınıftaki herkes",
    "maddeler": [
        "Kısa ve net cümleler kullan.",
        "Bir seferde tek bir şey söyle.",
        'Mecaz kullanma. "Çantada keklik" yerine "Bu adım kısa" de.',
        "Sıranı bekle. Sıra göstergesine bak.",
        "Arkadaşın yazarak cevap verebilir. Acele ettirme.",
        "Arkadaşın mola isterse nedenini sorma. Hazır olunca devam edersiniz.",
    ],
}

CHECKIN_YANITLARI = {
    "iyi": ("Teşekkürler. Hazır olduğunda başlayabiliriz.", False),
    "sakin": ("Teşekkürler. Hazır olduğunda başlayabiliriz.", False),
    "yorgun": ("Teşekkürler. İstersen önce kısa bir mola verebilirsin.", True),
    "endiseli": ('Teşekkürler. Önce "Bugün ne olacak?" kartına birlikte bakalım.', True),
    "bilmiyorum": ("Sorun değil. İstediğin zaman mola verebilirsin.", True),
}


def mevcut_asama(o: dict) -> int:
    kp = o.get("kademeli_program") or {}
    return kp["asama"] if kp.get("aktif") else 3


def yol_haritasi(o: dict) -> dict:
    asama = mevcut_asama(o)
    tema = o["tercih_profili"]["ilgi_alani"]
    t = TEMALAR[tema]
    tamam = o["katilim"]["tamamlanan_oturum"]
    return {
        "ogrenci": o["id"],
        "tema": tema,
        "harita_adi": t["harita"],
        "sade_mod": o["tercih_profili"]["sade_mod"],
        "mevcut_asama": asama,
        "asamalar": [
            {
                **a,
                "durum": "tamamlandi"
                if a["no"] < asama
                else ("simdiki" if a["no"] == asama else "kilitli"),
            }
            for a in ASAMALAR
        ],
        "duraklar": [
            {"no": i + 1, "ad": f"{t['durak']} {i + 1}", "acik": True} for i in range(tamam)
        ]
        + [{"no": tamam + 1, "ad": f"{t['durak']} {tamam + 1}", "acik": False}],
        "hazirim": o["katilim"]["hazirim"],
        "her_zaman": HER_ZAMAN,
    }


def _en_iyi_es(o: dict):
    ciftler = motor.tum_ciftler(list(durum.SINIF.values()), durum.ADIM_ADLARI, o["id"])
    return ciftler[0] if ciftler else None


def bugun_ne_olacak(o: dict) -> dict:
    """Oturumdan önce gösterilen dört karelik öngörülebilirlik kartı."""
    asama = mevcut_asama(o)
    t = TEMALAR[o["tercih_profili"]["ilgi_alani"]]
    temel = {"ogrenci": o["id"], "asama": asama, "sade_mod": o["tercih_profili"]["sade_mod"]}
    if asama == 0:
        return {
            **temel,
            "oturum_tipi": "prova",
            "es": None,
            "sure_dk": 4,
            "kareler": [
                {"baslik": "Kiminle?", "metin": "Bugün tek başına çalışacaksın."},
                {"baslik": "Ne yapacağız?", "metin": "Güçlü olduğun adımı yazarak anlatacaksın."},
                {"baslik": "Kaç dakika?", "metin": "Yaklaşık 4 dakika."},
                {"baslik": "Nasıl biter?", "metin": "Kısa bir geri bildirim alınca biter."},
            ],
            "her_zaman": HER_ZAMAN,
        }
    m = _en_iyi_es(o)
    if not m:
        return {
            **temel,
            "oturum_tipi": None,
            "es": None,
            "sure_dk": 0,
            "kareler": [{"baslik": "Bugün", "metin": "Bugün öğretmeninle çalışacaksın."}],
            "her_zaman": HER_ZAMAN,
        }
    es_id = m["ogrenci_b"] if m["ogrenci_a"] == o["id"] else m["ogrenci_a"]
    es = durum.SINIF[es_id]
    odak = m["odak"]
    if m["oturum_tipi"] == "isinma":
        sure, ne, biter = (
            3,
            "Yarım harita oyunu oynayacaksınız. Sende ipuçlarının yarısı, arkadaşında "
            "diğer yarısı var.",
            f"Doğru {t['nesne']} birlikte bulunca biter. Haritanda yeni bir durak açılır.",
        )
    else:
        adim_adi = durum.ADIM_ADLARI[odak["adim"]] if odak else ""
        if odak and odak["anlatan"] == o["id"]:
            ne = f'Sen anlatıcısın. Arkadaşına "{adim_adi}" adımını anlatacaksın.'
        else:
            ne = f'Arkadaşın sana "{adim_adi}" adımını anlatacak. Sen dinleyip soru soracaksın.'
        sure, biter = 5, "Kısa soru doğru cevaplanınca biter. Köprüye bir taş eklersiniz."
    return {
        **temel,
        "oturum_tipi": m["oturum_tipi"],
        "es": {"id": es["id"], "ad": es["ad"]},
        "odak": odak,
        "sure_dk": sure,
        "kareler": [
            {"baslik": "Kiminle?", "metin": f"{es['ad']} ile çalışacaksın."},
            {"baslik": "Ne yapacağız?", "metin": ne},
            {"baslik": "Kaç dakika?", "metin": f"Yaklaşık {sure} dakika."},
            {"baslik": "Nasıl biter?", "metin": biter},
        ],
        "her_zaman": HER_ZAMAN,
    }


def checkin(duygu: str) -> dict:
    mesaj, destek = CHECKIN_YANITLARI[duygu]
    return {
        "mesaj": mesaj,
        "oneriler": {
            "mola_hatirlat": destek,
            "sade_mod_oner": destek,
            "bugun_kartini_goster": destek,
        },
        "kaydedildi": False,
    }


def oyunlar(tema=None) -> list:
    sonuc = []
    for g in durum.ISINMA_OYUNLARI:
        if tema and g["tema"] != tema:
            continue
        sonuc.append(
            {k: g[k] for k in ("id", "tema", "ad", "hedef", "secenekler", "hazir_cumleler")}
        )
    return sonuc


def prova_yap(o: dict, adim: str, metin: str) -> dict:
    gb, kaynak = prova.geri_bildirim(
        {
            "adim": adim,
            "adim_adi": durum.ADIM_ADLARI[adim],
            "metin": metin,
            "ilgi_alani": o["tercih_profili"]["ilgi_alani"],
        }
    )
    return {"ogrenci": o["id"], "adim": adim, "geri_bildirim": gb, "kaynak": kaynak}


def asama_degistir(o: dict, yeni: int) -> dict:
    """Öğrenci yalnızca geri dönebilir; ilerletme öğretmen onayıyla olur (öğretmen önerileri)."""
    kp = o["kademeli_program"]
    if not kp.get("aktif"):
        raise ValueError("Öğrenci kademeli programda değil")
    if yeni > kp["asama"]:
        raise ValueError("İleri geçiş öğretmen onayıyla olur")
    kp["asama"] = yeni
    return kp
