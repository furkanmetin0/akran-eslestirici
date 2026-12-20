import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'ana_ekran.dart';
import 'ayarlar.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: Renkler.zemin,
    statusBarIconBrightness: Brightness.dark,
    statusBarBrightness: Brightness.light,
    systemNavigationBarColor: Renkler.zemin,
    systemNavigationBarIconBrightness: Brightness.dark,
  ));
  runApp(const AkranetUygulamasi());
}

class AkranetUygulamasi extends StatelessWidget {
  const AkranetUygulamasi({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AkraNet',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: Renkler.mavi,
          surface: Renkler.zemin,
        ),
        scaffoldBackgroundColor: Renkler.zemin,
        useMaterial3: true,
      ),
      home: const AnaEkran(),
    );
  }
}
