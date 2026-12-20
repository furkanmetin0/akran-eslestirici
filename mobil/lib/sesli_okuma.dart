import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:webview_flutter/webview_flutter.dart';

/// Sitedeki "Sesli oku" düğmesi tarayıcının speechSynthesis özelliğini kullanır.
/// Android WebView bu özelliği desteklemez. Bu sınıf sayfaya küçük bir yedek
/// (polyfill) ekler ve okuma isteklerini telefonun kendi metin okuma motoruna
/// (flutter_tts) iletir. Site kodunda hiçbir değişiklik gerekmez.
class SesliOkumaKoprusu {
  SesliOkumaKoprusu(this._denetleyici) {
    // Durdurma isteği zaten sayfadan geldiği için yalnızca bitiş ve hata
    // durumunda sayfaya haber verilir.
    _tts.setCompletionHandler(_bitti);
    _tts.setErrorHandler((_) => _bitti());
  }

  static const kanalAdi = 'AkranetSes';

  final WebViewController _denetleyici;
  final FlutterTts _tts = FlutterTts();

  /// Sayfa her yüklendiğinde çalıştırılır.
  static const String yedekBetik = r'''
(function () {
  if (window.__akranetSes) return;
  window.__akranetSes = true;
  var aktif = null;
  function gonder(veri) {
    try { AkranetSes.postMessage(JSON.stringify(veri)); } catch (e) {}
  }
  var ss = {
    speaking: false, pending: false, paused: false,
    speak: function (u) {
      aktif = u;
      ss.speaking = true;
      gonder({ tur: 'oku', metin: String(u.text || ''), dil: u.lang || 'tr-TR',
               hiz: Number(u.rate) || 1, perde: Number(u.pitch) || 1 });
      if (typeof u.onstart === 'function') { try { u.onstart({}); } catch (e) {} }
    },
    cancel: function () {
      aktif = null;
      ss.speaking = false;
      gonder({ tur: 'dur' });
    },
    pause: function () {}, resume: function () {},
    getVoices: function () { return []; },
    addEventListener: function () {}, removeEventListener: function () {}
  };
  window.__akranetSesBitti = function () {
    var u = aktif;
    aktif = null;
    ss.speaking = false;
    if (u && typeof u.onend === 'function') { try { u.onend({}); } catch (e) {} }
  };
  function Soz(metin) {
    this.text = metin || ''; this.lang = ''; this.rate = 1; this.pitch = 1; this.volume = 1;
    this.onstart = null; this.onend = null; this.onerror = null;
  }
  try {
    Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true, writable: true });
  } catch (e) { window.speechSynthesis = ss; }
  window.SpeechSynthesisUtterance = Soz;
})();
''';

  /// JavaScript kanalından gelen mesajı işler.
  Future<void> mesajAl(JavaScriptMessage mesaj) async {
    try {
      final veri = jsonDecode(mesaj.message) as Map<String, dynamic>;
      if (veri['tur'] == 'dur') {
        await _tts.stop();
        return;
      }
      if (veri['tur'] == 'oku') {
        final metin = (veri['metin'] as String? ?? '').trim();
        if (metin.isEmpty) {
          _bitti();
          return;
        }
        // speak() varsayılan olarak önceki okumayı keser (QUEUE_FLUSH).
        await _tts.setLanguage(veri['dil'] as String? ?? 'tr-TR');
        // Tarayıcıda 1.0 normal hızdır; Android motorunda normal hız 0.5'tir.
        final hiz = ((veri['hiz'] as num?)?.toDouble() ?? 1.0) * 0.5;
        await _tts.setSpeechRate(hiz.clamp(0.1, 1.0));
        await _tts.setPitch(((veri['perde'] as num?)?.toDouble() ?? 1.0).clamp(0.5, 2.0));
        await _tts.speak(metin);
      }
    } catch (e) {
      debugPrint('Sesli okuma hatası: $e');
      _bitti();
    }
  }

  /// Okuma bitince sitedeki düğmenin durumunu günceller.
  void _bitti() {
    _denetleyici
        .runJavaScript('window.__akranetSesBitti && window.__akranetSesBitti()')
        .catchError((_) {});
  }

  /// Uygulama arka plana geçince ya da sayfa yenilenince okumayı keser.
  Future<void> durdur() async {
    await _tts.stop();
    _bitti();
  }
}
