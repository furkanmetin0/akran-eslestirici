"""Eşleştirme motorunu (engine.py, saf fonksiyonlar) o anki sınıf durumuyla çağırır.

Geçmiş oturumlar (dönüşüm için) ve "önce dinlemek istiyorum" tercihleri burada eklenir;
böylece API, plan kartı, rehber ve oturum aynı eşleşmeyi görür.
"""

import engine
import state


def ciftler(ogrenci_id=None):
    return engine.tum_ciftler(
        list(state.SINIF.values()),
        state.ADIM_ADLARI,
        ogrenci_id,
        gecmis=state.gecmis_ciftleri(),
        dinlemek_isteyen=frozenset(state.DINLEMEK_ISTEYEN),
    )


def sinif():
    return engine.sinif_eslestir(
        list(state.SINIF.values()),
        state.ADIM_ADLARI,
        gecmis=state.gecmis_ciftleri(),
        dinlemek_isteyen=frozenset(state.DINLEMEK_ISTEYEN),
    )


def odak(a_id, b_id):
    """İki öğrencinin uzman istasyonu odağı (rol tercihleri dahil)."""
    A, B = state.SINIF[a_id], state.SINIF[b_id]
    _, a_og, b_og = engine.cift_skoru(A, B)
    return engine._odak(A, B, a_og, b_og, frozenset(state.DINLEMEK_ISTEYEN))


def en_iyi_es(ogrenci_id):
    c = ciftler(ogrenci_id)
    if not c:
        return None
    return c[0]["ogrenci_b"] if c[0]["ogrenci_a"] == ogrenci_id else c[0]["ogrenci_a"]
