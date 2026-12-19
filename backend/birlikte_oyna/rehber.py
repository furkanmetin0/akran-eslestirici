"""Adım rehberi: Birlikte Oyna şeridindeki 1-5 düğmelerinin içeriği.

Her adım için sabit bir anlatım (amaç, kimin ne yaptığı, kurallar, öğretmene not)
ve o anki canlı veri döner. Metinler öğrenciye ve öğretmene aynı dille yazılır:
kısa cümle, mecaz yok, etiket yok.
"""

import engine
import state

from . import akis, isinma, ogretmen_karari, sinif_koprusu, tercihler
from .oturum import ogrencinin_son_oturumu

ADIM_SIRASI = ["tercihler", "isinma", "ogretmen_karari", "uzman_istasyonu", "sinif_koprusu"]

ANLATIM = {
    "tercihler": {
        "ad": "Tercihler",
        "sure": "1-2 dakika",
        "amac": "Öğrenci oturumdan önce ekranını, konuşma biçimini ve ilgi dünyasını seçer. "
        "Sonra kiminle, ne yapacağını ve kaç dakika süreceğini görür. Sürpriz olmaz.",
        "roller": [
            ("Öğrenci", "Sade görünüm, konuşma biçimi ve dünyasını seçer; planı okur."),
            ("Arkadaşı", "Kendi tercihlerini seçer. Herkesin ekranı kendine göredir."),
            ("Öğretmen", "Hiçbir şey seçmez; tercihler öğrencinindir."),
        ],
        "kurallar": [
            "Tercihler tanı ya da etiket değildir. İstenen an değiştirilebilir.",
            "Konuşma biçimi oturumda hangi düğmelerin çıkacağını belirler "
            "(yazı, hazır cümle, emoji, konuşma).",
            "Seçilen dünya oyunun ve ortak görevin konusunu belirler.",
            '"Bugün ne olacak?" kartı her zaman başlamadan önce gösterilir.',
        ],
        "ogretmene_not": "Plan kartındaki adımlar oturumda birebir aynı sırayla gelir. "
        "Öğrenciye önceden okumak belirsizlik kaygısını azaltır.",
    },
    "isinma": {
        "ad": "Isınma oyunu: Yarım harita",
        "sure": "Yaklaşık 3 dakika",
        "amac": "Kademeli köprünün ilk aşamasındaki öğrenci, tanıdığı bir arkadaşıyla matematik "
        "yükü olmayan kısa bir oyun oynar. Amaç ders değil, birlikte çalışmaya ısınmak.",
        "roller": [
            ("İlk sıradaki öğrenci", "Haritanın bir yarısının ipuçlarını görür, birini paylaşır."),
            ("Arkadaşı", "Öteki yarının ipuçlarını görür, sırası gelince paylaşır."),
            ("İkisi birlikte", "İpuçlarını birleştirip doğru yeri seçer."),
        ],
        "kurallar": [
            "Tek başına kimse cevabı bulamaz: ipuçları ikiye bölünmüştür.",
            "Her paylaşım sırayı arkadaşa verir; ekranda sıranın kimde olduğu hep yazılıdır.",
            "Yanlış seçim can götürmez; ipuçlarına yeniden bakmaya davet eder.",
            "Aynı ikili aynı oyunu tekrar oynamaz. Her dünyada farklı oyunlar vardır.",
            "Mola her an verilebilir; açıklama gerekmez.",
        ],
        "ogretmene_not": "Oyun bitince deneme sayısı ve iki tarafın da ipucu paylaşıp paylaşmadığı "
        "görünür. Bu veri aşama geçişi önerisinde kullanılır.",
    },
    "ogretmen_karari": {
        "ad": "Öğretmen kararı",
        "sure": "Öğretmenin uygun gördüğü an",
        "amac": "Sistem bir sonraki aşamaya geçmeyi önerebilir, "
        "ama kararı her zaman öğretmen verir. "
        "Öneri, açık ve kontrol edilebilir kurallara dayanır.",
        "roller": [
            ("Sistem", "Kuralları kontrol eder, öneriyi dayandığı veriyle birlikte gösterir."),
            ("Öğretmen", "Uygular ya da bekletir; isterse kısa bir not ekler."),
            ("Öğrenci", "Yalnızca sonucu görür: yeni aşama ya da ısınmaya devam."),
        ],
        "kurallar": [
            'Öneri için: en az 3 tamamlanmış oturum, en çok 1 mola ve öğrencinin "hazırım" demesi.',
            "Öneri hiçbir zaman kendiliğinden uygulanmaz.",
            "Her karar zamanıyla kaydedilir; son karar geri alınabilir.",
            "Öneriler duygu ya da kişilik tahmini içermez; yalnızca katılım verisine dayanır.",
        ],
        "ogretmene_not": "Bekletmek de geçerli bir karardır. Öğrenci ısınma oyunlarına devam eder; "
        "koşullar yeniden oluşunca öneri tekrar gelir.",
    },
    "uzman_istasyonu": {
        "ad": "Uzman istasyonu",
        "sure": "Yaklaşık 5 dakika",
        "amac": "Bir adımda güçlü olan öğrenci, o adımda zorlanan arkadaşına anlatır. Anlatan "
        "öğrenci kendi bilgisini pekiştirir, öğrenen akranından öğrenir.",
        "roller": [
            ("Anlatan", "Diyalog kartını izleyerek anlatır, kendi cümleleriyle açıklama yazar."),
            ("Öğrenen", "Soru sorar, hazır cümlelerle cevap verir, sonda kısa soruyu çözer."),
            ("İkisi birlikte", "Kendi dünyalarından bir ortak görevi çözer."),
        ],
        "kurallar": [
            "Eşleşme açık-güçlü kuralına göredir: "
            "anlatanın skoru 0,75 ve üstü, öğrenenin 0,50'nin altı.",
            "Diyalog kartını yapay zekâ hazırlar; 8 saniyede gelmezse hazır kart kullanılır.",
            "Açıklama en az bir tam cümle olmalıdır.",
            "Ortak görevde yanlış cevap can götürmez; tekrar denenir.",
            "Anlama kontrolü yanlışsa ipucu açılır. Doğruysa köprüye taş eklenir.",
        ],
        "ogretmene_not": "Kartın kaynağı (yapay zekâ ya da hazır kart) ekranda yazar. "
        "Oturum sonunda öğrenenin skor değişimi ve deneme sayıları görünür.",
    },
    "sinif_koprusu": {
        "ad": "Sınıf köprüsü",
        "sure": "Hafta boyunca",
        "amac": "Her başarılı uzman istasyonu sınıfın ortak köprüsüne bir taş ekler. "
        "Köprü kimsenin tek başına bitiremeyeceği ortak bir hedeftir.",
        "roller": [
            ("Her ikili", "Başarılı bir oturumla bir taş ekler."),
            ("Sınıf", "Köprü tamamlanınca birlikte bir sınıf etkinliği açılır."),
            ("Öğretmen", "Hangi adımlarda taş biriktiğini görür, eksik kalan adımı planlar."),
        ],
        "kurallar": [
            "Puan tablosu ya da sıralama yoktur; öğrenciler birbiriyle yarışmaz.",
            "Her taşta kimin anlattığı, kimin öğrendiği ve hangi adım olduğu yazılıdır.",
            "Köprü belli doluluklara gelince sınıfa bir mesaj gösterilir.",
        ],
        "ogretmene_not": "Adım dağılımı, sınıfın hangi konuda "
        "daha çok akran desteği aldığını gösterir.",
    },
}


def _es(ogrenci_id):
    """Öğrencinin bu turdaki eşi: son oturumdaki arkadaşı ya da en iyi çifti."""
    son = ogrencinin_son_oturumu(ogrenci_id)
    if son and not son["bitti"]:
        a, b = son["ogrenciler"]
        return b if a == ogrenci_id else a
    ciftler = engine.tum_ciftler(list(state.SINIF.values()), state.ADIM_ADLARI, ogrenci_id)
    if not ciftler:
        return None
    c = ciftler[0]
    return c["ogrenci_b"] if c["ogrenci_a"] == ogrenci_id else c["ogrenci_a"]


def _canli_tercihler(ogrenci_id, es_id):
    kisiler = [ogrenci_id] + ([es_id] if es_id else [])
    return {
        "ogrenciler": [
            {
                "id": i,
                "ad": state.SINIF[i]["ad"],
                "tercih": {
                    "sade_mod": state.SINIF[i]["tercih_profili"]["sade_mod"],
                    "iletisim": tercihler.ILETISIM_ADLARI[
                        state.SINIF[i]["tercih_profili"]["iletisim"]
                    ],
                    "ilgi_alani": tercihler.TEMA_ADLARI[
                        state.SINIF[i]["tercih_profili"]["ilgi_alani"]
                    ],
                },
                "etkiler": tercihler.etkiler(state.SINIF[i]["tercih_profili"]),
            }
            for i in kisiler
        ],
        "plan": tercihler.bugun_plani(ogrenci_id, es_id) if es_id else None,
    }


def _canli_isinma(ogrenci_id):
    tema = state.SINIF[ogrenci_id]["tercih_profili"]["ilgi_alani"]
    son = next(
        (
            o
            for o in reversed(state.OTURUMLAR.values())
            if ogrenci_id in o["ogrenciler"] and o["tip"] == "isinma"
        ),
        None,
    )
    oturum = None
    if son:
        oturum = {
            "oyun": son["oyun"]["ad"],
            "bitti": son["bitti"],
            "paylasilan_ipucu": sum(1 for p in son["paylasilan"] if p.get("tur") == "ipucu"),
            "toplam_ipucu": sum(len(v) for v in son["ipuclari"].values()),
            "deneme": son["isinma"]["deneme"],
            "sira": state.SINIF[son["sira"]]["ad"],
        }
    return {
        "tema": tercihler.TEMA_ADLARI[tema],
        "oyunlar": isinma.oyunlar(tema),
        "tum_dunyalar": {
            tercihler.TEMA_ADLARI[t]: len(isinma.oyunlar(t)) for t in tercihler.TEMA_ADLARI
        },
        "oturum": oturum,
    }


def _canli_ogretmen_karari(ogrenci_id):
    o = state.SINIF[ogrenci_id]
    k = o["katilim"]
    kp = o["kademeli_program"]
    return {
        "kosullar": [
            {
                "ad": "Kademeli programda",
                "deger": "Evet" if kp.get("aktif") else "Hayır",
                "tamam": bool(kp.get("aktif")),
            },
            {
                "ad": "Tamamlanan oturum (en az 3)",
                "deger": str(k["tamamlanan_oturum"]),
                "tamam": k["tamamlanan_oturum"] >= 3,
            },
            {"ad": "Mola sayısı (en çok 1)", "deger": str(k["mola"]), "tamam": k["mola"] <= 1},
            {
                "ad": 'Öğrenci "hazırım" dedi',
                "deger": "Evet" if k.get("hazirim") else "Hayır",
                "tamam": bool(k.get("hazirim")),
            },
        ],
        "ozet": ogretmen_karari.ozet(ogrenci_id),
        "gecmis": ogretmen_karari.gecmis(ogrenci_id),
    }


def _canli_uzman(ogrenci_id, es_id):
    if not es_id:
        return {"odak": None}
    A, B = state.SINIF[ogrenci_id], state.SINIF[es_id]
    _, a_og, b_og = engine.cift_skoru(A, B)
    odak = engine._odak(A, B, a_og, b_og)
    son = next(
        (
            o
            for o in reversed(state.OTURUMLAR.values())
            if ogrenci_id in o["ogrenciler"] and o["tip"] == "uzman_istasyonu"
        ),
        None,
    )
    sonuc = {"odak": None, "oturum": None}
    if odak:
        anl, ogr = state.SINIF[odak["anlatan"]], state.SINIF[odak["ogrenen"]]
        sonuc["odak"] = {
            "adim": odak["adim"],
            "adim_adi": state.ADIM_ADLARI[odak["adim"]],
            "anlatan": anl["ad"],
            "anlatan_skor": anl["skorlar"][odak["adim"]],
            "ogrenen": ogr["ad"],
            "ogrenen_skor": ogr["skorlar"][odak["adim"]],
            "iki_yonlu": bool(a_og and b_og),
        }
    if son:
        asamalar = [
            ("Açıklama yazıldı", bool(son["aciklama"])),
            ("Ortak görev çözüldü", bool(son["ortak_gorev"] and son["ortak_gorev"]["dogru_mu"])),
            (
                "Anlama kontrolü doğru",
                bool(son["anlama_kontrolu"] and son["anlama_kontrolu"]["dogru_mu"]),
            ),
        ]
        sonuc["oturum"] = {
            "bitti": son["bitti"],
            "kart_kaynagi": son["kart_kaynagi"],
            "asamalar": [{"ad": a, "tamam": t} for a, t in asamalar],
            "skor_degisimi": son.get("skor_degisimi"),
        }
    return sonuc


def adim(adim_id, ogrenci_id):
    """Bir adımın rehberi: sabit anlatım + o anki durum + canlı veri."""
    if adim_id not in ANLATIM:
        raise KeyError(adim_id)
    es_id = _es(ogrenci_id)
    a = ANLATIM[adim_id]
    durum = next(x for x in akis.akis(ogrenci_id)["adimlar"] if x["id"] == adim_id)

    if adim_id == "tercihler":
        canli = _canli_tercihler(ogrenci_id, es_id)
    elif adim_id == "isinma":
        canli = _canli_isinma(ogrenci_id)
    elif adim_id == "ogretmen_karari":
        canli = _canli_ogretmen_karari(ogrenci_id)
    elif adim_id == "uzman_istasyonu":
        canli = _canli_uzman(ogrenci_id, es_id)
    else:
        canli = sinif_koprusu.durum()

    return {
        "id": adim_id,
        "no": ADIM_SIRASI.index(adim_id) + 1,
        "ad": a["ad"],
        "sure": a["sure"],
        "amac": a["amac"],
        "roller": [{"kim": k, "ne": n} for k, n in a["roller"]],
        "kurallar": a["kurallar"],
        "ogretmene_not": a["ogretmene_not"],
        "durum": durum["durum"],
        "durum_aciklamasi": durum["aciklama"],
        "es": es_id,
        "canli": canli,
    }
