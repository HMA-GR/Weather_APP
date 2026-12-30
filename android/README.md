# Android APK derleme

Android kabuğu yerel HTML, CSS, JavaScript ve ikonları APK içinde taşır. Telefon yalnızca tahmin ve şehir araması için Open-Meteo’ya HTTPS isteği yapar. Konum arama metni geocoding servisine, seçilen konumun koordinatları tahmin servisine gönderilir. Telefon konumuna izin verilirse tahmin için cihazın koordinatları kullanılır. Konum adı için Android’in konum adı servisi kullanılır, sonuç yoksa “Cihaz konumu” görünür. İzin verilmezse kayıtlı bir şehir veya varsayılan İstanbul kullanılabilir.

## Gerekli araçlar

- JDK 21, Node.js, Python 3 ve `zip`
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

APK `android/build/Weather-APP.apk` yolunda çıkar. Derleme paketin imzasını doğrular. Ayrı bir anahtar parolası varsa `WEATHER_KEY_PASSWORD` ile verilebilir. Elle derlenen bir güncellemeyi mevcut kurulumun üzerine yüklemek için aynı imzalama anahtarını ve daha yüksek bir `versionCode` kullan. Anahtar dosyasını ve parolasını depodan ayrı ve güvenli bir yerde yedekle. GitHub sürümü ilgili kaynak kodunu ve depodaki imzalanmış APK bağlantısını içerir.

## GitHub Actions ile imzalama

Depo ayarlarında **Settings → Secrets and variables → Actions** altında iki sır kullanılır.

| Sır | İçerik |
| --- | --- |
| `WEATHER_KEYSTORE_B64` | Sürüm 1.0.1’i imzalayan PKCS12 dosyasının Base64 değeri |
| `WEATHER_STORE_PASSWORD` | Aynı PKCS12 dosyasının parolası |

**Actions → İmzalı Android APK → Run workflow** ile bir test APK’sı derlenir. İmzalı paket tamamlanan çalışmanın **Artifacts → Weather-APP** bölümünde bulunur.

Bir güncelleme yayımlanacaksa test edilen commit’e `v1.0.2` gibi yeni bir sürüm etiketi gönderilir. İş akışı etiketin adını APK sürüm adı olarak kullanır. İmzayı 1.0.1 sertifikasıyla ve APK kimliğini beklenen sürümle karşılaştırdıktan sonra `Weather-APP.apk` dosyasını GitHub Release olarak yayımlar.

GitHub Actions her yeni çalışmaya `2 + GITHUB_RUN_NUMBER` değeriyle artan bir `versionCode` verir. Bu hesaplama mevcut imzalı 1.0.1 sürümünün kodu olan `2` değerinin üzerinde başlar. Aynı çalıştırma yeniden denendiğinde kod korunur. Manifestte elle sürüm kodu değişikliği gerekmez.

## Android ana ekran widget’ları

- Küçük 2 × 1 widget güncel sıcaklığı ve koşulu, geniş widget sonraki üç saatin sıcaklığını, yağış ihtimalini ve mm değerini gösterir.
- **Widget** sekmesindeki ekleme düğmeleri Android başlatıcısının sabitleme iletişim kutusunu açar. Başlatıcı bu işlemi desteklemiyorsa ana ekrandaki sistem widget seçicisini kullan.
- İki boyut da uygulamanın arka plan rengi ve metin paletini kullanır. Uygulamada saat değişince widget paleti de güncellenir. Android arka planda yeni tahmin aldığında palet güncel hava durumuna döner. Uygulama başarılı tahmini widget’lara aktarır. Uygulama kapalıyken Android yaklaşık 30 dakikada bir arka plan güncellemesi isteyebilir. Zamanlamayı Android belirler, ağ hatasında son kayıt ekranda kalır.
- Widget’ların sabit PNG ikonları Meteocons Filled SVG dosyalarından 96 piksel olarak rasterleştirilmiştir. Kaynak SVG ve lisans `prototype/icons` altındadır. Android hava kodu eşlemesi derleme sırasında ortak `prototype/data.js` dosyasından üretilir.

## Veri ve doğrulama

- Uygulama ilk açılışta telefon konumunu dener. Konum ikonundan **+** ile şehir, ilçe veya ondalık enlem ve boylam eklenebilir. Aynı menüden kayıtlı konum seçilir veya çöp kutusu ikonuyla silinir. Android sürümü koordinatları telefonun konum servisinden alır.
- Veriler Open-Meteo Forecast ve Geocoding API’lerinden alınır. Tahmin seçilen konumun yerel saatini kullanır. İlk kart güncel koşulları ve yaklaşan saatlik aralığın yağış tahminini birlikte gösterir. Eksik ölçümler **—** ile gösterilir. Canlı modda yağış olasılığı ile miktarı doğrudan sağlayıcıdan ayrı alanlar olarak gelir. [Open-Meteo API belgeleri](https://open-meteo.com/en/docs)
- Ana kartta büyük sıcaklık değerinin altında koşul adı ve varsa hissedilen derece orta nokta ile ayrılır.
- Günlük yağış yüzdesi Open-Meteo’nun `precipitation_probability_max` alanıdır. Gündüz ve o günü izleyen gece için en sık görülen saatlik hava kodu ayrı seçilir. Gece aralığı, gün batışından ertesi sabahın gün doğumuna uzanır.
- Güneş doğuşu ve batışı Open-Meteo’dan gelir. Ay evresi ile ay doğuşu ve batışı seçilen konum için cihazda Astronomy Engine ile hesaplanır. O yerel günde olay yoksa **—** görünür. [Astronomy Engine](https://github.com/cosinekitty/astronomy)
- Son başarılı tahmin cihazda saklanır. Uygulama tahmini açılışta ve ön planda her beş dakikada bir yeniler. Beş günlük tahminde güne dokununca sıcaklık, hissedilen sıcaklık ve rüzgar hamleleri yerel saate göre listelenir.
- APK derlendikten sonra `python3 prototype/test_live.py` komutu Playwright ile paketlenen arayüzü Open-Meteo biçimindeki örnek yanıtlar ve bağlantı kesintisiyle test eder. `prototype/test_prototype.py` çevrimdışı tasarım prototipini ayrıca denetler.
