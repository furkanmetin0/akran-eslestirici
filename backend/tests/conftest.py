"""Testler demo modunda başlar: .env'deki ayar ne olursa olsun giriş zorunlu değildir.

ai._env_yukle var olan değişkeni ezmez; bu yüzden değerler uygulama yüklenmeden önce yazılır.
Yetki kurallarını sınayan testler GIRIS_ZORUNLU'yu monkeypatch ile 1 yapar.
"""

import os

os.environ["GIRIS_ZORUNLU"] = "0"
os.environ["OGRETMEN_PIN"] = "1234"
