# Android APK derleme

Android kabuğu yerel HTML, CSS, JavaScript ve ikonları APK içinde taşır. Telefon yalnızca tahmin ve şehir araması için Open-Meteo’ya HTTPS isteği yapar. Konum arama metni geocoding servisine, seçilen konumun koordinatları tahmin servisine gönderilir. Cihaz konumu izni gerekmez.

## Gerekli araçlar

- JDK 21, Python 3 ve `zip`
- Android SDK Platform 35 ve Android SDK Build Tools 35.0.0
- APK imzalamak için bir PKCS12 veya JKS imzalama anahtarı

Android Studio SDK Manager ile veya `sdkmanager "platforms;android-35" "build-tools;35.0.0"` komutuyla SDK bileşenlerini kur. Daha önce kullanılan bir anahtar yoksa yerel bir anahtar üret:

~~~sh
keytool -genkeypair -keystore weather-app.p12 -alias weather-app -keyalg RSA -keysize 3072 -validity 10000
~~~

Depo kökünde derle:

~~~sh
export ANDROID_SDK_ROOT=/path/to/Android/Sdk
export WEATHER_KEYSTORE=/path/to/weather-app.p12
read -rs WEATHER_STORE_PASSWORD
export WEATHER_STORE_PASSWORD
./android/build.sh
unset WEATHER_STORE_PASSWORD
~~~

APK `android/build/Weather-APP.apk` yolunda çıkar. Derleme paketin imzasını doğrular. Ayrı bir anahtar parolası varsa `WEATHER_KEY_PASSWORD` ile verilebilir. Mevcut kuruluma güncelleme yüklemek için aynı imzalama anahtarı kullanılmalı ve `AndroidManifest.xml` içindeki `versionCode` artırılmalı. Anahtar dosyasını ve parolasını depodan ayrı ve güvenli bir yerde yedekle. GitHub sürümü ilgili kaynak kodunu ve depodaki imzalanmış APK bağlantısını içerir.

## GitHub Actions ile imzalama

Depo ayarlarında **Settings → Secrets and variables → Actions** altında iki sır kullanılır.

| Sır | İçerik |
| --- | --- |
| `WEATHER_KEYSTORE_B64` | Sürüm 1.0.1’i imzalayan PKCS12 dosyasının Base64 değeri |
| `WEATHER_STORE_PASSWORD` | Aynı PKCS12 dosyasının parolası |

**Actions → İmzalı Android APK → Run workflow** ile derlemeyi başlat. Yeni bir `v...` etiketi gönderildiğinde de derleme tetiklenir. İmzalı APK, tamamlanan çalışmanın **Artifacts → Weather-APP** bölümünden indirilir. İş akışı imzayı 1.0.1 sertifikasının SHA-256 iziyle karşılaştırır. GitHub sürüm sayfasına APK eklemek için indirilen dosyayı kullan.

Yeni sürüm oluştururken manifestteki `versionCode` değerini artır. 1.0.1 sürümünde bu değer `2` olarak kullanılır.

## Veri ve doğrulama

- Varsayılan konum İstanbul. Arama şehir, ilçe veya ondalık enlem ve boylam kabul eder.
- Veriler Open-Meteo Forecast ve Geocoding API’lerinden alınır. Tahmin seçilen konumun yerel saatini kullanır. İlk kart güncel koşulları ve yaklaşan saatlik aralığın yağış tahminini birlikte gösterir. Eksik ölçümler **—** ile gösterilir. Canlı modda yağış olasılığı ile miktarı doğrudan sağlayıcıdan ayrı alanlar olarak gelir. [Open-Meteo API belgeleri](https://open-meteo.com/en/docs)
- Güneş doğuşu ve batışı Open-Meteo’dan gelir. Ay evresi ile ay doğuşu ve batışı seçilen konum için cihazda Astronomy Engine ile hesaplanır. O yerel günde olay yoksa **—** görünür. [Astronomy Engine](https://github.com/cosinekitty/astronomy)
- Son başarılı tahmin cihazda saklanır. Uygulama açılışta yenilenir. **Yenile** düğmesi elle yeni tahmin ister.
- APK derlendikten sonra `python3 prototype/test_live.py` komutu Playwright ile paketlenen arayüzü Open-Meteo biçimindeki örnek yanıtlar ve bağlantı kesintisiyle test eder. `prototype/test_prototype.py` çevrimdışı tasarım prototipini ayrıca denetler.
