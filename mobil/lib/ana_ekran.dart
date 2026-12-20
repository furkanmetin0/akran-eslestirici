import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

import 'ayarlar.dart';
import 'sesli_okuma.dart';

/// Siteyi tam ekran açan tek ekran.
class AnaEkran extends StatefulWidget {
  const AnaEkran({super.key});

  @override
  State<AnaEkran> createState() => _AnaEkranState();
}

class _AnaEkranState extends State<AnaEkran> with WidgetsBindingObserver {
  late final WebViewController _web;
  late final SesliOkumaKoprusu _ses;
  final Uri _site = Uri.parse(siteAdresi);

  bool _sayfaHazir = false; // ilk sayfa yüklendi mi
  bool _sunucuHazir = apiSaglikAdresi.isEmpty; // backend uyandı mı
  bool _bekleniyorUzun = false; // "sunucu uyanıyor" yazısı gösterilsin mi
  bool _beklemeyiAtla = false; // kullanıcı "yine de devam et" dedi mi
  String? _hata; // ana sayfa yüklenemediyse mesaj
  int _ilerleme = 0;
  DateTime? _sonGeriBasma;
  Timer? _uzunZamanlayici;

  bool get _perdeAcik => _hata == null && !(_sayfaHazir && (_sunucuHazir || _beklemeyiAtla));

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _web = WebViewController();
    _ses = SesliOkumaKoprusu(_web);
    _webAyarla();
    _sunucuyuUyandir();
    _uzunZamanlayici = Timer(const Duration(seconds: 5), () {
      if (mounted) setState(() => _bekleniyorUzun = true);
    });
  }

  Future<void> _webAyarla() async {
    await _web.setJavaScriptMode(JavaScriptMode.unrestricted);
    await _web.setBackgroundColor(Renkler.zemin);
    // Ekran sabit kalsın: iki parmakla yakınlaştırma kapalı.
    await _web.enableZoom(false);
    await _web.addJavaScriptChannel(
      SesliOkumaKoprusu.kanalAdi,
      onMessageReceived: _ses.mesajAl,
    );
    await _web.setNavigationDelegate(NavigationDelegate(
      onProgress: (p) {
        if (mounted) setState(() => _ilerleme = p);
      },
      onPageStarted: (_) {
        _ses.durdur();
      },
      onPageFinished: (_) async {
        await _web.runJavaScript(SesliOkumaKoprusu.yedekBetik).catchError((_) {});
        if (mounted) setState(() => _sayfaHazir = true);
      },
      onWebResourceError: (hata) {
        // Yalnızca ana sayfa yüklenemezse hata ekranı gösterilir;
        // bir resim ya da yazı tipi gelmezse site çalışmaya devam eder.
        if (hata.isForMainFrame ?? true) {
          if (mounted) {
            setState(() => _hata = 'Siteye ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.');
          }
        }
      },
      onNavigationRequest: _gezinmeKarari,
    ));

    final platform = _web.platform;
    if (platform is AndroidWebViewController) {
      await AndroidWebViewController.enableDebugging(kDebugMode);
      await platform.setMediaPlaybackRequiresUserGesture(false);
      // Telefonun yazı boyutu ayarı sayfayı büyütüp düzeni bozmasın. Daha büyük
      // yazı isteyen öğrenci sitedeki Sade mod'u kullanır (yazı orada büyür).
      await platform.setTextZoom(100);
    }

    await _web.loadRequest(_site);
  }

  /// Sitenin kendi sayfaları uygulamada açılır; başka sitelere giden
  /// bağlantılar (e-posta, telefon, dış site) telefonun ilgili uygulamasında açılır.
  Future<NavigationDecision> _gezinmeKarari(NavigationRequest istek) async {
    final uri = Uri.tryParse(istek.url);
    if (uri == null) return NavigationDecision.prevent;
    final webAdresi = uri.scheme == 'http' || uri.scheme == 'https';
    if (webAdresi && (uri.host == _site.host || !istek.isMainFrame)) {
      return NavigationDecision.navigate;
    }
    if (uri.scheme == 'about' || uri.scheme == 'data' || uri.scheme == 'blob') {
      return NavigationDecision.navigate;
    }
    await launchUrl(uri, mode: LaunchMode.externalApplication).catchError((_) => false);
    return NavigationDecision.prevent;
  }

  /// Render'ın ücretsiz planında backend uykudaysa ilk istek 30-50 sn sürer.
  /// Uygulama açılırken sağlık adresine istek atıp sunucunun kalkmasını bekler.
  Future<void> _sunucuyuUyandir() async {
    if (apiSaglikAdresi.isEmpty) return;
    final istemci = HttpClient()..connectionTimeout = const Duration(seconds: 20);
    final bitis = DateTime.now().add(const Duration(seconds: 90));
    while (mounted && !_sunucuHazir && DateTime.now().isBefore(bitis)) {
      try {
        final istek = await istemci.getUrl(Uri.parse(apiSaglikAdresi));
        final yanit = await istek.close().timeout(const Duration(seconds: 60));
        await yanit.drain<void>();
        if (yanit.statusCode == 200) {
          if (mounted) setState(() => _sunucuHazir = true);
          break;
        }
      } catch (_) {
        // Sunucu henüz kalkmadı ya da bağlantı yok; kısa bir süre sonra yeniden dene.
      }
      await Future<void>.delayed(const Duration(seconds: 3));
    }
    istemci.close(force: true);
    // 90 sn içinde kalkmadıysa site yine açılır; site kendi hata mesajını gösterir.
    if (mounted && !_sunucuHazir) setState(() => _beklemeyiAtla = true);
  }

  Future<void> _yenidenDene() async {
    setState(() {
      _hata = null;
      _sayfaHazir = false;
    });
    if (!_sunucuHazir) {
      _beklemeyiAtla = false;
      _sunucuyuUyandir();
    }
    await _web.loadRequest(_site);
  }

  /// Android geri tuşu: önce sitede bir önceki sayfaya döner, en başta
  /// iki kez basılırsa uygulamadan çıkar.
  Future<void> _geriTusu() async {
    if (_hata == null && await _web.canGoBack()) {
      await _web.goBack();
      return;
    }
    final simdi = DateTime.now();
    if (_sonGeriBasma != null && simdi.difference(_sonGeriBasma!) < const Duration(seconds: 2)) {
      await SystemNavigator.pop();
      return;
    }
    _sonGeriBasma = simdi;
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(const SnackBar(
        content: Text('Çıkmak için geri tuşuna tekrar bas'),
        duration: Duration(seconds: 2),
        behavior: SnackBarBehavior.floating,
      ));
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState durum) {
    if (durum == AppLifecycleState.paused) _ses.durdur();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _uzunZamanlayici?.cancel();
    _ses.durdur();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _geriTusu();
      },
      child: Scaffold(
        body: SafeArea(
          child: Stack(
            children: [
              WebViewWidget(controller: _web),
              if (_sayfaHazir && _ilerleme < 100 && _hata == null)
                LinearProgressIndicator(
                  value: _ilerleme / 100,
                  minHeight: 3,
                  color: Renkler.mavi,
                  backgroundColor: Colors.transparent,
                ),
              if (_perdeAcik) _acilisPerdesi(),
              if (_hata != null) _hataEkrani(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _acilisPerdesi() {
    final sunucuBekleniyor = _sayfaHazir && !_sunucuHazir;
    return ColoredBox(
      color: Renkler.ikonZemin,
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(28),
                child: Image.asset('assets/ikon.png', width: 120, height: 120),
              ),
              const SizedBox(height: 24),
              const Text(
                'Akranet',
                style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800, color: Renkler.murekkep),
              ),
              const SizedBox(height: 28),
              const SizedBox(
                width: 28,
                height: 28,
                child: CircularProgressIndicator(strokeWidth: 3, color: Renkler.mavi),
              ),
              if (_bekleniyorUzun) ...[
                const SizedBox(height: 20),
                Text(
                  sunucuBekleniyor
                      ? 'Sunucu uyanıyor. Bu, uzun aradan sonraki ilk açılışta 1 dakika kadar sürebilir.'
                      : 'Yükleniyor…',
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 15, color: Renkler.soluk, height: 1.4),
                ),
                if (sunucuBekleniyor) ...[
                  const SizedBox(height: 12),
                  TextButton(
                    onPressed: () => setState(() => _beklemeyiAtla = true),
                    child: const Text('Beklemeden devam et'),
                  ),
                ],
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _hataEkrani() {
    return ColoredBox(
      color: Renkler.zemin,
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.wifi_off_rounded, size: 56, color: Renkler.soluk),
              const SizedBox(height: 16),
              const Text(
                'Bağlantı kurulamadı',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Renkler.murekkep),
              ),
              const SizedBox(height: 8),
              Text(
                _hata!,
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 15, color: Renkler.soluk, height: 1.4),
              ),
              const SizedBox(height: 24),
              FilledButton.icon(
                onPressed: _yenidenDene,
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('Tekrar dene'),
                style: FilledButton.styleFrom(
                  backgroundColor: Renkler.mavi,
                  padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
