"""Adım 5: Sınıf köprüsü.

Her başarılı uzman istasyonu sınıfın ortak köprüsüne bir taş ekler.
Köprü kimsenin tek başına bitiremeyeceği ortak bir hedeftir: puan tablosu ya da
sıralama yoktur, öğrenciler birbiriyle yarışmaz.

Her taş kayda geçer: hangi ikili, hangi adım, ne zaman.
"""

import state

# Köprü belli doluluklara gelince sınıfa gösterilen mesajlar.
KILOMETRE_TASLARI = [
    (0.25, "Köprünün ilk taşları yerinde."),
    (0.5, "Köprünün yarısı tamam."),
    (0.875, "Son bir taş kaldı."),
    (1.0, "Köprü tamamlandı! Sınıfça birlikte başardınız."),
]


def tas_ekle(anlatan, ogrenen, adim, oturum_id=None):
    """Köprüye yeni bir taş koyar ve taşın kaydını döner."""
    taslar = state.KOPRU["taslar"]
    tas = {
        "no": len(taslar) + 1,
        "anlatan": anlatan,
        "ogrenen": ogrenen,
        "adim": adim,
        "oturum": oturum_id,
        "tarih": state.simdi(),
    }
    taslar.append(tas)
    state.KOPRU["tas"] = min(state.KOPRU["hedef"], len(taslar))
    return tas


def tamamlandi():
    return state.KOPRU["tas"] >= state.KOPRU["hedef"]


def kisa():
    """Oturum yanıtlarına eklenen kısa köprü bilgisi."""
    return {"tas": state.KOPRU["tas"], "hedef": state.KOPRU["hedef"], "tamamlandi": tamamlandi()}


def _mesaj(oran):
    gecilen = [m for esik, m in KILOMETRE_TASLARI if oran >= esik]
    if gecilen:
        return gecilen[-1]
    return "Köprü yeni başlıyor. İlk taşı koyan ikili siz olabilirsiniz."


def durum():
    """Köprünün tamamı: taşlar (adlarla), sınıfa gösterilecek mesaj, adım dağılımı."""
    tas, hedef = state.KOPRU["tas"], state.KOPRU["hedef"]
    ad = {i: o["ad"] for i, o in state.SINIF.items()}
    taslar = [
        {
            **t,
            "anlatan_ad": ad.get(t["anlatan"], t["anlatan"]),
            "ogrenen_ad": ad.get(t["ogrenen"], t["ogrenen"]),
            "adim_adi": state.ADIM_ADLARI.get(t["adim"], t["adim"]),
        }
        for t in state.KOPRU["taslar"]
    ]
    adim_dagilimi = {a: sum(1 for t in taslar if t["adim"] == a) for a in state.ADIM_ADLARI}
    return {
        "tas": tas,
        "hedef": hedef,
        "tamamlandi": tas >= hedef,
        "kalan": max(0, hedef - tas),
        "mesaj": _mesaj(tas / hedef if hedef else 1),
        "taslar": list(reversed(taslar)),  # en yeni taş başta
        "adim_dagilimi": adim_dagilimi,
        "katki_veren_ogrenci": len({t["anlatan"] for t in taslar} | {t["ogrenen"] for t in taslar}),
    }
