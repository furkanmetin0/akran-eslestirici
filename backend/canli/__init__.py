"""Canlı katman: Birlikte Oyna'yı iki ayrı cihazdan oynamak.

Tek sunucu süreci, bellekte durum (veritabanı, Redis yok): uygulama tek örnek olarak çalışmalı.

WebSocket: /ws/canli?token=...  (her mesajda "tip" alanı)

İstemciden gelen:
  ping                              10 sn'de bir; bağlantının canlı olduğunu söyler
  hazirim / hazir_degilim           çevrimiçi eşleşme bekleme listesine gir / çık (cezasız)
  davet_yanit {davet_id, kabul}     "Başlayalım" ya da "Şimdi değil"
  kod_olustur / koda_katil {kod}    4 haneli oyun koduyla eşleşme
  hamle {oturum_id, tur, deger}     birlikte_oyna/oturum.py hamle() kurallarıyla
  mesaj {oturum_id, tur, deger}     tur: kalip | emoji | yazi (yazı yalnızca öğretmen izin verdiyse)

Sunucudan giden:
  durum {varlik, metin}             cevrimici | hazir_bekliyor | oturumda | bagli_degil
  davet {davet}                     arkadaş, oyun, adım sayısı; önce görülür, sonra başlar
  davet_kapandi {metin}             ret sessizdir; öteki tarafa yalnızca nazik bir cümle
  kod {kod}                         oluşturulan oyun kodu
  oturum {oturum}                   yalnızca ogrenci_gorunumu(o, ogrenci): arkadaşın ipuçları
                                    ve doğru cevap yok
  sira_sende                        sıra bu öğrenciye geçti (geri sayım yok)
  arkadas_baglanti {bagli, metin}   kopma duraklatmadır, ceza değildir
  mesaj {mesaj}                     oturum içi hazır cümle, emoji ya da izinli kısa yazı
  hata {metin}                      sakin dille
  sinif {ogrenciler}                yalnızca öğretmene: her öğrencinin bağlantı durumu
"""
