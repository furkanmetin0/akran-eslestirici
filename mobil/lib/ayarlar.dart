import 'package:flutter/material.dart';

/// Uygulamanın açtığı site. Derlerken değiştirilebilir:
///   flutter run --dart-define=SITE_URL=http://192.168.1.20:5174
const String siteAdresi = String.fromEnvironment(
  'SITE_URL',
  defaultValue: 'https://kopruacik-web.onrender.com/',
);

/// Backend'in sağlık adresi. Render'ın ücretsiz planında API 15 dakika boşta
/// kalınca uyur; uygulama açılırken bu adrese istek atıp sunucuyu uyandırır.
/// Boş bırakılırsa uyandırma adımı atlanır.
const String apiSaglikAdresi = String.fromEnvironment(
  'API_SAGLIK_URL',
  defaultValue: 'https://kopruacik-api.onrender.com/api/health',
);

/// Sitedeki stiller.css ile aynı renkler.
class Renkler {
  static const zemin = Color(0xFFFBF8F3);
  static const ikonZemin = Color(0xFFFFF7F2);
  static const murekkep = Color(0xFF2B3A55);
  static const soluk = Color(0xFF5E6B82);
  static const mavi = Color(0xFF2F6FA8);
  static const maviAcik = Color(0xFFD5E8F7);
  static const nane = Color(0xFFC8EBD9);
}
