"""İstasyon 3: Sohbet kalıpları.

Kısa bir durumda ne denebileceği seçilir. Tek bir "doğru" yoktur: işe yarayan seçenekler
seçimden sonra işaretlenir ve her seçeneğin nazik bir açıklaması vardır.

Sayaç: istasyon her açılışta bir tur kimliği alır (baslat). O turdaki ilk seçim sayacı
1 artırır; aynı turdaki diğer seçimler artırmaz.
"""

import state
from birlikte_oyna.ortak import HamleHatasi, secim_numarasi

from . import ilerleme


def durumlar():
    """Seçimden önceki hal: "işe yarar" bilgisi ve açıklamalar gizli."""
    return [
        {
            "id": d["id"],
            "durum": d["durum"],
            "soru": d["soru"],
            "secenekler": [s["metin"] for s in d["secenekler"]],
        }
        for d in state.SOHBET_KALIPLARI
    ]


def baslat(ogrenci_id):
    tid = f"k{len(state.KALIP_TURLARI) + 1}"
    state.KALIP_TURLARI[tid] = {"ogrenci": ogrenci_id, "sayildi": False}
    return {"tur": tid}


def sec(ogrenci_id, tur_id, durum_id, secim):
    tur = state.KALIP_TURLARI.get(tur_id)
    if not tur or tur["ogrenci"] != ogrenci_id:
        raise HamleHatasi("Bu tur bulunamadı. İstasyonu yeniden aç.")
    durum = next((d for d in state.SOHBET_KALIPLARI if d["id"] == durum_id), None)
    if not durum:
        raise HamleHatasi("Bu durum bulunamadı")
    i = secim_numarasi(secim)
    if not 0 <= i < len(durum["secenekler"]):
        raise HamleHatasi("Böyle bir seçenek yok")
    if not tur["sayildi"]:
        tur["sayildi"] = True
        ilerleme.arttir(ogrenci_id, "kalip")
    secilen = durum["secenekler"][i]
    return {
        "durum": durum_id,
        "secilen": {"no": i, **secilen},
        "ise_yarayanlar": [
            {"no": n, "metin": s["metin"]}
            for n, s in enumerate(durum["secenekler"])
            if s["ise_yarar"]
        ],
    }
