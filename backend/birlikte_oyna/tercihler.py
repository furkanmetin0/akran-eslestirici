"""Adım 1: Tercihler ve "Bugün ne olacak?" planı.

Öğrenci oturumdan önce ekranını, konuşma biçimini ve ilgi dünyasını seçer.
Ardından kiminle, ne yapacağını ve kaç dakika süreceğini adım adım görür:
belirsizlik azalır, sürpriz olmaz.

Tercihler tanı ya da etiket değildir; her öğrenci istediği an değiştirebilir.
"""

import engine
import state

from . import eslesme
from .ortak import HamleHatasi

ALAN_ADLARI = {
    "sade_mod": "Sade görünüm",
    "yapilandirilmis_sohbet": "Adım adım sohbet",
    "iletisim": "Konuşma biçimi",
    "ilgi_alani": "Dünyam",
}

ILETISIM_ADLARI = {
    "yazili": "Yazarak",
    "hazir_cumle": "Hazır cümlelerle",
    "emoji": "Emojiyle",
    "sozlu": "Konuşarak",
}

TEMA_ADLARI = {
    "trenler": "Trenler",
    "uzay": "Uzay",
    "hayvanlar": "Hayvanlar",
    "blok_dunyasi": "Blok dünyası",
}

# Her tercihin oturumda neyi değiştirdiği. Öğrenci ve öğretmen aynı açıklamayı görür.
ILETISIM_ETKISI = {
    "yazili": "Açıklamanı yazarak yaparsın; konuşman gerekmez.",
    "hazir_cumle": "Hazır cümle düğmeleriyle konuşursun; istersen kendin de yazabilirsin.",
    "emoji": (
        "Kısa cevaplar için emoji düğmeleri çıkar (👍 Anladım gibi); "
        "açıklama için yazı kutusu yine açık."
    ),
    "sozlu": 'Arkadaşına konuşarak anlatırsın; anlatınca "Sözlü anlattım" düğmesine basarsın.',
}

# Oturumdan önce herkese aynı kart (yalnızca bir öğrenciye değil): akranlar hazırlıksız kalmasın.
AKRAN_HAZIRLIK = {
    "baslik": "İyi anlatıcı, iyi dinleyici",
    "maddeler": [
        "Kısa ve net cümleler kur.",
        "Sıranı bekle; ekranda sıranın kimde olduğu yazar.",
        'Mecaz ve şaka yerine açık söyle: "Pay üstteki sayıdır."',
        "Arkadaşın mola verirse bekle; dönünce kaldığınız yerden devam edersiniz.",
    ],
}


def _deger_adi(alan, deger):
    if alan == "iletisim":
        return ILETISIM_ADLARI.get(deger, deger)
    if alan == "ilgi_alani":
        return TEMA_ADLARI.get(deger, deger)
    return "Açık" if deger else "Kapalı"


def etkiler(tercih):
    """Seçilen tercihlerin oturumda neyi değiştirdiğini düz cümlelerle döner."""
    sonuc = [
        "Ekran sade: süs, hareket ve gölge yok."
        if tercih["sade_mod"]
        else "Ekran renkli ve canlı; istediğin an sadeleştirebilirsin.",
        ILETISIM_ETKISI[tercih["iletisim"]],
        f"Oyunlar ve görevler {TEMA_ADLARI[tercih['ilgi_alani']].lower()} dünyasından gelir.",
    ]
    if tercih["yapilandirilmis_sohbet"]:
        sonuc.append("Sohbet adım adım ilerler: ekranda sıradaki cümle hep yazılıdır.")
    return sonuc


def profil(ogrenci_id):
    """Tercih kartının ihtiyaç duyduğu her şey: tercihler, etkileri, aşama ve son değişiklikler."""
    o = state.SINIF[ogrenci_id]
    kp = o["kademeli_program"]
    return {
        "ogrenci": ogrenci_id,
        "tercih_profili": o["tercih_profili"],
        "etkiler": etkiler(o["tercih_profili"]),
        "asama": kp["asama"] if kp.get("aktif") else None,
        "hazirim": o["katilim"].get("hazirim", False),
        "gecmis": [g for g in state.TERCIH_GECMISI if g["ogrenci"] == ogrenci_id][-5:],
    }


def kaydet(ogrenci_id, yeni):
    """Tercihleri kaydeder; değişen her alanı geçmişe yazar."""
    o = state.SINIF[ogrenci_id]
    eski = o["tercih_profili"]
    for alan, deger in yeni.items():
        if eski.get(alan) != deger:
            state.TERCIH_GECMISI.append(
                {
                    "ogrenci": ogrenci_id,
                    "alan": alan,
                    "alan_adi": ALAN_ADLARI.get(alan, alan),
                    "eski": _deger_adi(alan, eski.get(alan)),
                    "yeni": _deger_adi(alan, deger),
                    "zaman": state.simdi(),
                }
            )
    o["tercih_profili"] = dict(yeni)
    return o["tercih_profili"]


def hazirim_ayarla(ogrenci_id, hazirim):
    """Öğrencinin "Hazırım" bildirimi; aşama geçişi önerisinin şartlarından biridir."""
    o = state.SINIF[ogrenci_id]
    o["katilim"]["hazirim"] = bool(hazirim)
    return o["katilim"]


def _cift(ogrenci_id, es_id=None):
    """Öğrencinin en iyi çifti; es_id verilirse o arkadaşla olan çift."""
    ciftler = eslesme.ciftler(ogrenci_id)
    if es_id:
        ciftler = [c for c in ciftler if es_id in (c["ogrenci_a"], c["ogrenci_b"])]
    return ciftler[0] if ciftler else None


def bugun_plani(ogrenci_id, es_id=None):
    """ "Bugün ne olacak?" kartı: kiminle, hangi etkinlik, hangi adımlar, kaç dakika.

    es_id verilirse plan o arkadaşla yapılacak oturum içindir (demo: Deniz ile Ada).
    Eşleşme yoksa plan boş döner ve öğretmene yönlendirir.
    """
    ben = state.SINIF[ogrenci_id]
    kp = ben["kademeli_program"]
    if kp.get("aktif") and kp["asama"] == 0:
        return {
            "ogrenci": ogrenci_id,
            "var": False,
            "kesif": True,
            "mesaj": (
                "Bugün önce yol haritanı ve oturumun nasıl geçtiğini tanıyacaksın. "
                "Arkadaşınla oyun sonra."
            ),
        }
    cift = _cift(ogrenci_id, es_id)
    if not cift:
        return {
            "ogrenci": ogrenci_id,
            "var": False,
            "mesaj": (
                "Şu an senin için uygun bir eşleşme yok. "
                "Öğretmenin seninle bir etkinlik planlayacak."
            ),
        }

    es_id = cift["ogrenci_b"] if cift["ogrenci_a"] == ogrenci_id else cift["ogrenci_a"]
    es_ad = state.SINIF[es_id]["ad"]
    yazili = ben["tercih_profili"]["iletisim"] == "yazili"
    odak = cift["odak"]
    tip = cift["oturum_tipi"]
    rol_daveti = None

    if tip == "isinma":
        baslik = "Isınma oyunu"
        sure = 3
        adimlar = [
            f"{es_ad} ile birlikte oynayacaksın.",
            "İkinizde de yarım bir harita var. Elindeki ipuçlarını sırayla paylaşacaksınız.",
            "Doğru yeri birlikte seçeceksiniz. Yanlış seçim sorun değil, tekrar denersiniz.",
            "Bitince yol haritanda yeni bir istasyon açılır.",
        ]
    else:
        if not odak:
            raise HamleHatasi("Bu ikili için uzman istasyonu adımı yok")
        baslik = "Uzman istasyonu"
        sure = 5
        adim_adi = state.ADIM_ADLARI[odak["adim"]]
        anlatan_ben = odak["anlatan"] == ogrenci_id
        # Anlatıcılık bir davettir: iki yönlü eşleşmede öğrenci "önce dinlemek istiyorum" diyebilir.
        if ogrenci_id in state.DINLEMEK_ISTEYEN:
            rol_daveti = {
                "durum": "dinleyecek",
                "metin": (
                    f"Bu tur önce dinleyeceksin; {es_ad} anlatacak. "
                    "İstersen anlatıcı olmaya dönebilirsin."
                ),
            }
        elif anlatan_ben and cift["karsilikli"]:
            rol_daveti = {
                "durum": "davet",
                "metin": (
                    "Anlatıcı olman bir davet. İstersen bu tur önce dinleyebilirsin; "
                    f"o zaman {es_ad} anlatır."
                ),
            }
        elif anlatan_ben:
            rol_daveti = {
                "durum": "hazirlik",
                "metin": (
                    "Hazırlanmak için zamanın var. "
                    "Ekrandaki kart sırayla ne söyleyeceğini gösterir."
                ),
            }
        adimlar = [
            f"{es_ad} ile birlikte çalışacaksın.",
            f'Sen "{adim_adi}" adımını anlatacaksın{", yazarak" if yazili else ""}.'
            if anlatan_ben
            else f'{es_ad} sana "{adim_adi}" adımını anlatacak.',
            "Birlikte yaklaşık 60 saniyelik bir görev çözeceksiniz.",
            f"{es_ad} kısa bir soru cevaplayacak. Doğru olursa köprüye taş koyarsınız."
            if anlatan_ben
            else "Sonunda kısa bir soru cevaplayacaksın. Yanlış cevap sorun değil, ipucu açılır.",
        ]

    return {
        "ogrenci": ogrenci_id,
        "var": True,
        "es": es_id,
        "es_ad": es_ad,
        "oturum_tipi": tip,
        "baslik": baslik,
        "sure_dakika": sure,
        "adimlar": adimlar,
        "odak": odak,
        "neden": cift["neden"],
        "guvence": 'İstediğin an "Mola ver" düğmesine basabilirsin. Açıklama yapman gerekmez.',
        "akran_hazirlik": AKRAN_HAZIRLIK,
        "rol_daveti": rol_daveti,
        "yeni_arkadas": _yeni_arkadas(ben, state.SINIF[es_id]),
    }


ES_ILETISIM = {
    "yazili": "Yazarak konuşmayı seçmiş.",
    "hazir_cumle": "Hazır cümlelerle konuşmayı seçmiş.",
    "sozlu": "Sesli konuşmayı seçmiş.",
}


def _yeni_arkadas(ben, es):
    """Sınıfa açılan öğrencinin ilk yeni arkadaşıysa kısa tanıtım (yalnızca iletişim tercihi)."""
    if not engine.ilk_yeni_arkadas(ben, es):
        return None
    return {
        "metin": f"{es['ad']} sınıfından, yeni bir arkadaş.",
        "tanit": ES_ILETISIM.get(es["tercih_profili"].get("iletisim"), ""),
    }


def dinleme_tercihi(ogrenci_id, dinlemek):
    """ "Önce dinlemek istiyorum" ya da geri al. Oturum açılmadan önce geçerlidir."""
    if dinlemek:
        state.DINLEMEK_ISTEYEN.add(ogrenci_id)
    else:
        state.DINLEMEK_ISTEYEN.discard(ogrenci_id)
    return {"ogrenci": ogrenci_id, "dinlemek": ogrenci_id in state.DINLEMEK_ISTEYEN}
