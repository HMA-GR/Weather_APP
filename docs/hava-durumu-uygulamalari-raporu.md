# Hava durumu uygulamaları karşılaştırması

## Weather_APP için öneri

İlk Android APK, kullanıcının üç sorusuna yanıt versin: **Yağmur ne zaman bekleniyor? İhtimali ve miktarı ne kadar? Sıcaklık gün içinde nasıl değişecek?** Seçilen konum için bunları 24 saatlik görünümde bir araya getirelim. Ana ekran widget’ı en yakın yağış aralığını, güncel sıcaklığı ve son güncelleme saatini göstersin.

Uygulama dünya genelinde koordinatla çalışsın. Şehir, ilçe ve mahalle aramasıyla başlayalım, aramada çıkmayan yerler için koordinatla seçim sunalım. Kullanıcı animasyonları seçsin. Uygulama, seçilen dosyaları hava durumu kodlarına bağlasın ve widget aynı setin sabit ikonlarını kullansın.

## Kaynak kapsamı

GitHub projeleri için geliştiricilerin özellik listeleri, dağıtım bağlantıları ve teknik belgeleri incelendi. Google Play ve App Store'a doğrudan erişim Cloud ağ politikası nedeniyle engellendi. Aşağıdaki «geliştirici belgesi» satırları erişilen GitHub belgelerine dayanır. Ticari örnekler yaygın olarak tanıtılan özellikleriyle karşılaştırmaya dahil edildi. Güncel mağaza sürümü, ülke kapsamı, fiyat ve abonelik paketi doğrulanamadı. Karşılaştırma cihaz testi içermiyor.

## Mağazalarda dağıtılan uygulamalar

| Uygulama | Özellikler ve kaynak durumu | Weather_APP'e uyarlanabilecek fikir | Kaynak |
|---|---|---|---|
| **AccuWeather** · Android ve iOS | Dakika odaklı MinuteCast, saatlik ve günlük tahmin, RealFeel, radar ve uyarılar. Mağaza sürümü doğrudan doğrulanamadı. | Yağışın beklenen saatini ana ekranda özetle. Hissedilen sıcaklığı Open-Meteo alanıyla göster ve tahmin aralığını belirt. | [Google Play](https://play.google.com/store/apps/details?id=com.accuweather.android) · [App Store](https://apps.apple.com/us/app/accuweather-weather-alerts/id300048137) |
| **Windy.com** · Android ve iOS | Animasyonlu rüzgâr haritası, tahmin modeli ve harita katmanları, radar ve uydu görünümleri. Mağaza sürümü doğrudan doğrulanamadı. | Harita eklenirse katmanı ve tahmin saatini görünür tut. Model seçimini ayrıntı ekranında değerlendir. | [Google Play](https://play.google.com/store/apps/details?id=com.windyty.android) · [App Store](https://apps.apple.com/us/app/windy-com-weather-radar/id1161387262) |
| **CARROT Weather** · iOS | Kişiselleştirilebilir sunum, widget’lar ve mizahi tahminler. Mağaza sürümü ve paket kapsamı doğrulanamadı. | Görsel kişiselleştirmeyi hava durumu bilgisiyle birlikte sun. Bizde en önemli seçim, koşula göre kullanılacak animasyon seti. | [App Store](https://apps.apple.com/us/app/carrot-weather-alerts-radar/id961390574) |
| **WeatherMaster** · Android | Geliştirici belgesi Play bağlantısını, konuma göre kaynak seçimini ve Open-Meteo dahil çok sayıda sağlayıcıyı doğruluyor. Bazı sağlayıcılar anahtar istiyor. | Her kayıtlı konum kendi ayarlarını tutabilsin. İlk sürümde tek sağlayıcı kullanmak kurulumu ve hata ayıklamayı kolaylaştırır. | [GitHub](https://github.com/PranshulGG/WeatherMaster) · [Google Play](https://play.google.com/store/apps/details?id=com.pranshulgg.weather_master) |
| **OSS Weather** · Android ve iOS | Geliştirici belgesi iki mağaza bağlantısını, Open-Meteo / OpenWeather / Météo-France tahminlerini ve RainViewer radarını doğruluyor. | Noktasal tahmin ile radar farklı kaynaklardan gelebilir. Harita bağımsız geliştirilebilir. | [GitHub](https://github.com/Akylas/oss-weather) · [Google Play](https://play.google.com/store/apps/details?id=com.akylas.weather) · [App Store](https://apps.apple.com/fr/app/oss-weather/id1499117252) |

## GitHub'da doğrulanan uygulama örnekleri

| Proje | Belgelenen özellikler | Weather_APP için çıkarım | Kaynak |
|---|---|---|---|
| **Breezy Weather** | Ayrıntılı 24 saat grafikleri, farklı widget’lar, özel ikon paketleri, isteğe bağlı konum, ekran okuyucu ve yerelleştirme desteği. Sağlayıcı matrisi tahmin, gözlem ve uyarı kapsamını ayrı gösteriyor. | Grafik erişilebilir bir saatlik listeyle desteklensin. Hava durumu kodu ile görsel dosyası arasındaki eşleştirme tek yerde dursun. | [Özellikler](https://github.com/breezy-weather/breezy-weather) · [Sağlayıcı matrisi](https://github.com/breezy-weather/breezy-weather/blob/main/docs/SOURCES.md) |
| **QuickWeather** | Saatlik sıcaklık ve yağış, sıcaklık/yağış grafiği, yedi günlük tahmin, tam ekran radar ve bildirimler. Open-Meteo seçeneği anahtar istemiyor. | Yağış ve sıcaklığı aynı zaman ekseninde sun. Radarı daha sonra açılan bir ekran olarak düşün. | [GitHub](https://github.com/TylerWilliamson/QuickWeather) · [Google Play](https://play.google.com/store/apps/details?id=com.ominous.quickweather) |
| **Meteograph** | Open-Meteo ile 48 saatlik ve 7 günlük widget, sıcaklık çizgisi ve yağış çubukları, çevrimdışı önbellek ve eski veri göstergesi. | Geniş widget’ta birkaç saatlik kompakt tahmin göster. Bağlantı kesilirse eldeki tahminin güncelleme saatini görünür tut. Projenin kodu BSL 1.1 lisanslıdır. | [GitHub](https://github.com/timbortnik/widget) · [Google Play](https://play.google.com/store/apps/details?id=org.bortnik.meteogram) |
| **GeometricWeather** | Android sürümünde harici ikon paketleri ve farklı dağıtım için derleme varyantları. iOS deposunda widget modülü ve TestFlight bağlantısı belgeleniyor. | Uygulama ve widget, seçilen görsel setin ortak kod eşlemesini kullansın. | [Android](https://github.com/WangDaYeeeeee/GeometricWeather) · [iOS](https://github.com/WangDaYeeeeee/GeometricWeather-iOS) · [İkon paketleri](https://github.com/WangDaYeeeeee/IconProvider-For-GeometricWeather) |

## Özellik öncelikleri

| Özellik | Sürüm | Veri ve uygulama kararı |
|---|---|---|
| **24 saatlik sıcaklık ve yağış** | İlk APK | Sıcaklık çizgisi, mm cinsinden yağış çubukları ve seçilen saatin yağış olasılığı. Grafiği metin veya listeyle de okunabilir kıl. |
| **Yağış özeti** | İlk APK | Beklenen yağış aralığını, o aralığın olasılığını ve tahmini toplam miktarı göster. |
| **Küresel konum ve favoriler** | İlk APK | Arama sonuçlarında bölge ve ülke göster. Aynı adlı yerler koordinatla ayırt edilsin. Cihaz konumu isteğe bağlı olsun. Aramada bulunamayan mahalle için koordinat seçimi çalışsın. |
| **Bugün ve 7 günlük özet** | İlk APK | Güncel sıcaklık ve hissedilen sıcaklık, günlük en düşük/en yüksek değer ve yağış özeti. |
| **Android widget** | İlk APK | Küçük boyutta güncel koşul ve en yakın saatlik yağış ihtimali. Geniş boyutta birkaç saatin sıcaklık, olasılık ve mm bilgisi. Dokununca doğru konum açılsın. |
| **Çevrimdışı son tahmin** | İlk APK | Konum bazında son başarılı yanıtı sakla. Uygulama ve widget aynı önbelleği kullansın. Ağ hatası mevcut tahmini silmesin. |
| **Kullanıcının seçtiği görseller** | İlk APK | Gündüz/gece varyantları, sabit widget ikonları ve azaltılmış hareket seçeneği. İlk seti kullanıcı seçsin. |
| **UV, rüzgâr, güneş saatleri ve hava kalitesi** | Sonraki sürüm | Hava kalitesi ayrı Open-Meteo uç noktasıdır. Kullanılan AQI ölçeğini göster. |
| **Yağış hatırlatması** | Sonraki sürüm | Kayıtlı konum ve seçilebilir eşik için bildirim. Sessiz saatler ve aynı olayın tekrarlarını önleme. |
| **Radar, dakika bazlı tahmin ve resmî uyarılar** | Sağlayıcı incelemesinden sonra | Radar için lisanslı katman, dakika verisi için bölge bazında kapsam kontrolü, resmî uyarılar için yetkili akış gerekir. |

## Uygulama ayrıntıları

- **Yağış aralığı ve miktarı.** precipitation_probability saatlik olasılığı, precipitation o zaman adımındaki toplam yağışı mm olarak verir. 16.00 satırındaki yağış 15.00–16.00 aralığına, temperature_2m ise 16.00 anına aittir. Tam gelecek saatlerden 24 saatlik pencere oluştururken ilk tamamlanmamış aralıkla nasıl çalışıldığını tanımla ve gerektiğinde ek zaman adımı çek. Olasılıkları toplama. Toplam miktarı ilgili mm değerlerinden hesapla ve eksik öngörüyü sıfır olarak yazma. Yeni kar snowfall ile ayrı, cm cinsinden sunulabilir. [Open-Meteo tahmin belgesi](https://open-meteo.com/en/docs)
- **Konum ve saat dilimi.** Tahmin noktası koordinatla belirlenir. Yakın iki mahalle aynı model hücresinde olabilir. Her tahmini seçili konumun yerel saatinde göster. Yaz/kış saati geçişinde yinelenen saatleri benzersiz zaman damgalarıyla ayırt et. °C/°F ve 12/24 saat ayarlarını cihaz varsayılanından başlat. [Open-Meteo konum arama](https://open-meteo.com/en/docs/geocoding-api) · [Model kapsamı](https://github.com/open-meteo/open-meteo)
- **Widget yenilemesi.** Kotlin ve Jetpack Compose uygulamasında Glance ile başla. WorkManager ile örneğin 60 dakikalık periyodik yenileme hedefle ve elle yenileme sun. Android zamanlamayı erteleyebilir. Aynı konum için birden fazla widget tek ağ isteğinden yararlansın. [Jetpack Glance](https://developer.android.com/develop/ui/compose/glance) · [WorkManager](https://developer.android.com/develop/background-work/background-tasks/persistent/getting-started/define-work)
- **Görsel seçimi.** Açık gündüz, açık gece, bulutlu, sisli, yağmurlu, karlı ve gök gürültülü koşullar için önizleme listesi hazırla. Seçilen animasyonları weather_code ve is_day ile bağla. Bilinmeyen kod için nötr ikon kullan. APK ile dağıtılacak her dosyanın lisansını kaydet. [Meteocons](https://bas.dev/work/meteocons) · [LottieFiles hava durumu galerisi](https://lottiefiles.com/free-animations/weather)
- **Yayın koşulları.** Open-Meteo'nun ücretsiz barındırılan servisi ticari olmayan kullanım içindir. Veri atfını ekle, reklam veya ücretli dağıtım düşünülürse servis planını yayın öncesi değerlendir. Cihaz konumu seçilirse tahmin koordinatının sağlayıcıya gönderildiğini açıkla. [Open-Meteo GitHub](https://github.com/open-meteo/open-meteo) · [Servis koşulları](https://open-meteo.com/en/terms)

## İlk APK için kabul ölçütleri

1. Üç farklı ülkedeki şehirler bulunabiliyor, aynı adlı yerler ayırt ediliyor ve aramada olmayan konuma koordinatla ulaşılabiliyor.
2. Sonraki 24 saatin sıcaklığı, yağış olasılığı ve yağış miktarı okunabiliyor. Yağış aralıkları, eksik değerler ve yaz/kış saati geçişi doğru işleniyor.
3. Küçük ve geniş widget ana ekrana ekleniyor, doğru konumu açıyor ve son güncelleme saatini gösteriyor. Bağlantı geri geldiğinde tahmin yenilenebiliyor.
4. Uçak modunda son başarılı tahmin gösteriliyor. Daha önce veri alınmadıysa durum açıkça belirtiliyor.
5. Kullanıcının seçtiği animasyonlar desteklenen koşullarda oynuyor. Hareket azaltıldığında sabit ikon ve erişilebilir hava durumu açıklaması gösteriliyor.
6. APK gerçek bir Android cihaza kurulup widget ekleme, elle yenileme ve widget’tan tahmin açma akışları doğrulanıyor.
