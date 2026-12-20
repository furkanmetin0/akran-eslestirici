# Akranet mobil (Flutter)

Akranet web sitesini (https://kopruacik-web.onrender.com) Android ve iOS uygulaması olarak açan Flutter projesi.
Site uygulamanın içinde tam ekran çalışır. Sitede yapılan her değişiklik, Render'a yüklendiği anda uygulamada da görünür;
uygulamayı yeniden derlemek gerekmez.

## Uygulamanın siteye eklediği şeyler

| Özellik | Açıklama |
|---|---|
| Sesli okuma | Android WebView, sitenin kullandığı `speechSynthesis` özelliğini desteklemez. Uygulama bunu telefonun kendi metin okuma motoruna (`flutter_tts`) bağlar. Sitedeki "Sesli oku" düğmesi değişiklik yapmadan çalışır. |
| Sunucuyu uyandırma | Render'ın ücretsiz planında API 15 dk boşta kalınca uyur. Uygulama açılırken `/api/health` adresine istek atar ve sunucu kalkana kadar açılış ekranında bekler (en fazla 90 sn, "Beklemeden devam et" düğmesi var). |
| Geri tuşu | Sitede bir önceki sayfaya döner. En baştayken iki kez basılırsa uygulamadan çıkar. |
| Bağlantı hatası | İnternet yoksa "Bağlantı kurulamadı" ekranı ve "Tekrar dene" düğmesi gösterilir. |
| Dış bağlantılar | Başka sitelere, e-posta ve telefon bağlantıları telefonun ilgili uygulamasında açılır. |
| İkon ve açılış ekranı | Sitenin `ikon-512.png` dosyasından üretildi. |

## Klasörler

```
mobil/
├── lib/
│   ├── main.dart         # uygulama girişi, tema
│   ├── ana_ekran.dart    # WebView, açılış perdesi, hata ekranı, geri tuşu
│   ├── sesli_okuma.dart  # speechSynthesis yedeği + flutter_tts köprüsü
│   └── ayarlar.dart      # site adresi, API sağlık adresi, renkler
├── assets/               # ikon ve açılış görseli
├── android/  ios/        # platform dosyaları (flutter create ile üretildi)
└── pubspec.yaml
```

## Hazır APK'yı telefona kurma (en kolay yol)

1. `akranet.apk` dosyasını telefona gönder (USB, Google Drive, WhatsApp vb.).
2. Telefonda dosyaya dokun. "Bilinmeyen kaynaklardan yükleme" izni sorarsa izin ver.
3. Uygulama "Akranet" adıyla kurulur.

## Bilgisayarda geliştirme (Windows)

### 1. Gerekenleri kur (bir kez)
```powershell
winget install --id Google.AndroidStudio -e
winget install --id Git.Git -e
```
Flutter SDK: https://docs.flutter.dev/get-started/install/windows adresinden zip'i indir,
`C:\src\flutter` klasörüne aç ve `C:\src\flutter\bin` klasörünü PATH'e ekle.
Ardından yeni bir PowerShell penceresinde:
```powershell
flutter doctor --android-licenses
flutter doctor
```
Android Studio'yu bir kez açıp ilk kurulum sihirbazını bitir (Android SDK'yı o indirir).

### 2. Çalıştır
Telefonu USB ile bağla ve telefonda **Geliştirici seçenekleri → USB hata ayıklama** ayarını aç.
Ya da Android Studio'da bir emülatör başlat.
```powershell
cd C:\Users\furka\Documents\akran-eslestirici\mobil
flutter pub get
flutter run
```

### 3. Bilgisayarda çalışan siteyle test et
Backend (`backend-v3`, port 8001) ve frontend (`frontend-v3`, port 5174) açıkken:
```powershell
# Emülatör için (10.0.2.2 = bilgisayarın kendisi):
flutter run --dart-define=SITE_URL=http://10.0.2.2:5174 --dart-define=API_SAGLIK_URL=

# Gerçek telefon için (aynı Wi-Fi, bilgisayarın IP adresiyle):
flutter run --dart-define=SITE_URL=http://192.168.1.20:5174 --dart-define=API_SAGLIK_URL=
```
Telefondan erişim için frontend'i `npm run dev -- --host` ile başlat. Frontend'in API adresini de
`frontend-v3/.env` dosyasında `VITE_API_URL=http://192.168.1.20:8001/api` yap; backend'i
`uvicorn main:app --reload --host 0.0.0.0 --port 8001` ile başlat.

### 4. APK üret
```powershell
flutter build apk --release
```
Çıktı: `build\app\outputs\flutter-apk\app-release.apk`

Play Store'a yüklemek için `flutter build appbundle` kullan ve kendi imza anahtarını tanımla:
https://docs.flutter.dev/deployment/android#signing-the-app (şu an sürüm derlemesi hata ayıklama anahtarıyla imzalanıyor).

### iOS
iOS derlemesi yalnızca Mac'te, Xcode ile yapılabilir: `flutter build ios`.

## İkonu ya da açılış ekranını değiştirmek
`assets/` içindeki görselleri değiştir, sonra:
```powershell
dart run flutter_launcher_icons
dart run flutter_native_splash:create
```
