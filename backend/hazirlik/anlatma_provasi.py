"""İstasyon 4: Anlatma provası.

Öğrenci bir adımı (önce güçlü adımları) 1-3 cümleyle yazar. Kısa, olumlu bir geri bildirim
ve "Arkadaşın bunu sorabilir" sorusu gelir. Yapay zekâ yalnızca burada kullanılır; 8 sn içinde
geçerli yanıt yoksa hazır geri bildirim gelir.

Öğrencinin metni yalnızca bu istekte kullanılır: saklanmaz, loglanmaz. Yalnızca sayaç artar.
Arkadaşın sorusuna öğrencinin yazdığı cevap sunucuya hiç gönderilmez; arayüz sabit bir
kapanış gösterir.
"""

import ai
import engine
import state
from birlikte_oyna.ortak import HamleHatasi

from . import ilerleme

EN_AZ = 10
EN_COK = 400
KISA_MESAJ = "Bir cümle daha yazar mısın?"
KAPANIS = "Güzel. Arkadaşın sorarsa bunu söyleyebilirsin."


def adimlar(ogrenci_id):
    """Anlatılabilecek adımlar; öğrencinin güçlü adımları önde. Açıklar gösterilmez."""
    skorlar = state.SINIF[ogrenci_id]["skorlar"]
    guclu = engine.strengths(skorlar)
    liste = [
        {"id": a["id"], "ad": a["ad"], "guclu": a["id"] in guclu} for a in state.KONU["adimlar"]
    ]
    # Güçlüler önde, kendi içinde en güçlü başta; ötekiler konu sırasıyla. Skor gösterilmez.
    return sorted(liste, key=lambda a: (not a["guclu"], -skorlar.get(a["id"], 0) * a["guclu"]))


def anlat(ogrenci_id, adim, metin):
    if adim not in state.ADIM_ADLARI:
        raise HamleHatasi("Bu adım bulunamadı")
    metin = (metin or "").strip()
    if len(metin) > EN_COK:
        raise HamleHatasi(f"En çok {EN_COK} karakter yazabilirsin. Biraz kısaltır mısın?")
    if len(metin) < EN_AZ:
        return {"tamam": False, "mesaj": KISA_MESAJ}
    girdi = {
        "adim": adim,
        "adim_adi": state.ADIM_ADLARI[adim],
        "ilgi_alani": state.SINIF[ogrenci_id]["tercih_profili"]["ilgi_alani"],
        "metin": metin,
    }
    geri, kaynak = ai.prova_geri_bildirimi(girdi)
    ilerleme.arttir(ogrenci_id, "anlatma")
    return {"tamam": True, **geri, "kaynak": kaynak, "kapanis": KAPANIS}
