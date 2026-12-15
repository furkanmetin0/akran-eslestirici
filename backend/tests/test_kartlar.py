from app.services.kartlar import kart_bul


def test_onayli_kart_bulunur(tmp_path):
    (tmp_path / "zincir_kurali__carpim_kurali.yaml").write_text("onayli: true\nbaslik: x\n")
    assert kart_bul("zincir_kurali", "carpim_kurali", tmp_path)["baslik"] == "x"


def test_onaysiz_veya_olmayan_kart_dondurulmez(tmp_path):
    (tmp_path / "a__b.yaml").write_text("onayli: false\n")
    assert kart_bul("a", "b", tmp_path) is None
    assert kart_bul("yok", "yok", tmp_path) is None
