# Hava durumu uygulamaları karşılaştırması

## Weather_APP için öneri

İlk Android APK, kullanıcının üç sorusuna yanıt versin: **Yağmur ne zaman bekleniyor? İhtimali ve miktarı ne kadar? Sıcaklık gün içinde nasıl değişecek?** Seçilen konum için bunları 24 saatlik görünümde bir araya getirelim. Ana ekran widget’ı en yakın yağış aralığını, güncel sıcaklığı ve son güncelleme saatini göstersin.

Uygulama dünya genelinde koordinatla çalışsın. Şehir, ilçe ve mahalle aramasıyla başlayalım, aramada çıkmayan yerler için koordinatla seçim sunalım. Kullanıcı animasyonları seçsin. Uygulama, seçilen dosyaları hava durumu kodlarına bağlasın ve widget aynı setin sabit ikonlarını kullansın.

## İnceleme kapsamı

26 Aralık 2026'da 14 uygulamanın toplam 20 mağaza ilanı doğrudan okundu. Karşılaştırma ağırlıklı olarak ABD mağaza metinlerine dayanıyor. OSS Weather iOS için Fransa mağazası kullanıldı. Türkiye’de ayrıca 10 ilan kontrol edildi. GitHub'daki iki ek proje ile toplam 16 uygulama değerlendirildi.

«İlanda» ibaresi geliştiricinin mağaza açıklamasındaki beyanını gösterir. Özellikler cihazda denenmedi ve sağlayıcıların doğruluk iddiaları karşılaştırılmadı. Bir ilanda açıklanmayan işlev, tabloda diğer platformdan varsayılmadı. Mağaza sayfasına erişim, radar veya uyarının o ülkede çalıştığını tek başına göstermez.

## Google Play ve App Store karşılaştırması

| Uygulama | Mağazada öne çıkan özellikler | Platform, kapsam veya paket farkı | Weather_APP için fikir | Kaynak |
|---|---|---|---|---|
| **AccuWeather** | Yağış türü, şiddeti ve başlama/bitiş saatine odaklanan dört saatlik MinuteCast, RealFeel, radar, kar birikimi ve uyarılar. | iOS ilanı premium widget’ları, Play ilanı Wear OS desteğini ayrıca listeliyor. | İlk ekranda beklenen yağış aralığını ve hissedilen sıcaklığı öne çıkar. | [Play](https://play.google.com/store/apps/details?id=com.accuweather.android) · [App Store](https://apps.apple.com/us/app/accuweather-weather-forecast/id300048137) |
| **Windy.com** | Rüzgâr, radar, uydu, hava kalitesi ve başka katmanlar. Küresel ve bölgesel model karşılaştırması. | Play ilanı widget ve Wear OS, iOS ilanı Apple Watch ve CarPlay listeliyor. Daha uzun radar arşivi Premium kapsamında. | Harita eklenirse katman, kaynak, zaman ve gözlem/tahmin ayrımı görünür olsun. | [Play](https://play.google.com/store/apps/details?id=com.windyty.android) · [App Store](https://apps.apple.com/us/app/windy-com-weather-radar/id1161387262) |
| **The Weather Channel** | Saatlik tahmin, üç saatlik ana ekran widget’ı, radar ve kullanıcıya göre ayarlanabilen uyarılar. | Her iki ilan 15 dakikalık tahmin ayrıntısını ve gelişmiş 72 saatlik radar görünümünü Premium altında listeliyor. | Geniş widget için üç saatlik okunabilir bir şerit iyi bir başlangıç. | [Play](https://play.google.com/store/apps/details?id=com.weather.Weather) · [App Store](https://apps.apple.com/us/app/the-weather-channel-radar/id295646461) |
| **Weather & Radar** | Yağış, bulut ve şimşeği tek bir haritada birleştiren WeatherRadar, günlük tahmin, widget, UV ve AQI. | Android ilanı Android Auto’yu, iOS ilanı reklamsız aboneliği ayrıca açıklıyor. | Harita ilk açıldığında bir anlaşılır katman seçili olsun. Radar ve tahmin zamanlarını ayırt et. | [Play](https://play.google.com/store/apps/details?id=de.wetteronline.wetterapp) · [App Store](https://apps.apple.com/us/app/weather-radar/id545993260) |
| **MyRadar** | Doğrudan animasyonlu radar haritasıyla açılıyor. Rüzgâr ve fırtına katmanları, yakın yağış bildirimi, ABD NWS uyarıları. | Play ilanı Wear OS kutucuklarını, iki ilan da gelişmiş ABD radar istasyonu seçeneklerini ücretli paketlerde listeliyor. | Harita geliştirildiğinde seçilen konumda hızlı açılmalı. Resmî uyarıda otorite ve bölgeyi göster. | [Play](https://play.google.com/store/apps/details?id=com.acmeaom.android.myradar) · [App Store](https://apps.apple.com/us/app/myradar-accurate-weather-radar/id322439990) |
| **Today Weather** | Yağış olasılığı ve miktarı, çoklu sağlayıcı ve radar, saatli ve grafikli widget’lar, düzen/renk/ikon ayarları. | Android ilanı kapsamın konuma, sağlayıcıya ve cihaza bağlı olduğunu belirtir. Bütün ikon setleri ve gelişmiş radarın bazı işlevleri Premium. | Önce iki okunabilir widget; daha sonra kullanıcı hangi ölçümlerin görüneceğini seçebilir. | [Play](https://play.google.com/store/apps/details?id=mobi.lockdown.weather) |
| **Apple Weather** | Saatlik ve günlük ayrıntılar, favori eşitleme, hareketli haritalar, yağış bildirimleri, ana ekran ve kilit ekranı widget’ları, mevsimsel ortalamalar. | İlanda dakika bazlı yağış ve diğer bazı özellikler için ülke/bölge sınırı belirtiliyor. | Saatlik görünüm ile mevsimsel karşılaştırmayı ayrı ekranlara yerleştir. | [App Store](https://apps.apple.com/us/app/weather/id1069513131) |
| **CARROT Weather** | Kişilik seçenekleri, saatlik/günlük tahmin ve ayrıntılı arayüz kişiselleştirme. | İlanda widget ve daha fazla kaynak Premium; gelişmiş radar, model karşılaştırması ve bazı uyarılar Premium Ultra kapsamında. | Kullanıcının seçtiği animasyonlarla görsel kişiselleştirme sağla. Temel tahmini her temada aynı okunabilirlikte tut. | [App Store](https://apps.apple.com/us/app/carrot-weather-alerts-radar/id961390574) |
| **Yr** | Saat ilerledikçe animasyonlu gökyüzü, hava grafiği, 90 dakikalık yakın yağış tahmini, hava kalitesi ve yerel gözlemler. | Tahmin sağlayıcısı Norveç Meteoroloji Enstitüsü. İlan yakın tahmin için dünya geneli kapsama sözü vermiyor. | Saat seçildiğinde animasyon ve tüm ölçümler aynı tahmin dilimini göstersin. | [App Store](https://apps.apple.com/us/app/yr/id490989206) |
| **Weathergraph** | Sıcaklık çizgisi ve yağış/kar çubukları, saatlik görünüm, çoklu model karşılaştırması ve büyük widget’lar. | Radar, model karşılaştırması, yağış zamanlaması ve tahmin widget’ları Pro listesinde. İlanda tahmin, radar ve yakın tahmin için farklı sağlayıcılar bulunuyor. | Sıcaklık, yağış miktarı ve olasılığa aynı zaman ekseninde erişim sağla. | [App Store](https://apps.apple.com/us/app/weathergraph-weather-widget/id1501958576) |
| **WeatherMaster** | Play ilanı iki görsel tarz, hava durumu özetleri, farklı arama/tahmin sağlayıcıları ve kişiselleştirme listeliyor. | GitHub belgesi bazı kaynakların anahtar istediğini ayrıntılandırıyor. | İkon ve tema seçimini sağlayıcıdan bağımsız tut. | [Play](https://play.google.com/store/apps/details?id=com.pranshulgg.weather_master) · [GitHub](https://github.com/PranshulGG/WeatherMaster) |
| **OSS Weather** | Her iki ilan çoklu tahmin sağlayıcısı ve yağış haritası bildiriyor. | Play ilanı ayrıca yapılandırılabilir widget, çevrimdışı önbellek ve ikon sağlayıcılarını açıklıyor. Fransa iOS ilanı widget ve önbellek için ayrıntı vermiyor. | Uygulama ile widget’ın seçili konumu ve son başarılı tahmini paylaşması değerli. | [Play](https://play.google.com/store/apps/details?id=com.akylas.weather) · [App Store FR](https://apps.apple.com/fr/app/oss-weather/id1499117252) · [GitHub](https://github.com/Akylas/oss-weather) |
| **QuickWeather** | 48 saat sıcaklık ve yağış, güncel koşullar, yedi günlük tahmin, tam ekran radar ve hava bildirimleri. | Play ve GitHub açıklamaları Open-Meteo seçeneğinin API anahtarı gerektirmediğini söylüyor. | Ana grafikte gündelik planlama ve hızlı konum değiştirme öncelikli olabilir. | [Play](https://play.google.com/store/apps/details?id=com.ominous.quickweather) · [GitHub](https://github.com/TylerWilliamson/QuickWeather) |
| **Meteograph** | 48 saat ve yedi gün için boyutu değiştirilebilir Android widget’ları. Sıcaklık çizgisi, yağış çubukları ve şu an işareti. | Play ve GitHub, Open-Meteo kaynağını ve BSL 1.1 kod lisansını belgeliyor. | Geniş widget’ta saat işaretini ve ölçü birimlerini küçük boyutta da okunabilir tut. | [Play](https://play.google.com/store/apps/details?id=org.bortnik.meteogram) · [GitHub](https://github.com/timbortnik/widget) |

### Türkiye mağaza kontrolü

Türkiye App Store sayfaları AccuWeather, Windy.com, CARROT, Apple Weather, Weathergraph ve Yr için açıldı. Google Play’de Türkiye parametresiyle AccuWeather, Windy.com, Today Weather ve Meteograph ilanları açıldı. Bunlar ilan erişimini doğruluyor. İstanbul, Ankara veya başka bir konumda dakika yağışı, radar, uyarı veya abonelik koşulları ayrıca test edilmeli. [App Store TR örneği](https://apps.apple.com/tr/app/weather/id1069513131) · [Google Play TR örneği](https://play.google.com/store/apps/details?id=mobi.lockdown.weather&hl=tr&gl=TR)

## GitHub'da doğrulanan uygulama örnekleri

| Proje | Belgelenen özellikler | Weather_APP için çıkarım | Kaynak |
|---|---|---|---|
| **Breezy Weather** | Ayrıntılı 24 saat grafikleri, farklı widget’lar, özel ikon paketleri, isteğe bağlı konum, ekran okuyucu ve yerelleştirme desteği. Sağlayıcı matrisi tahmin, gözlem ve uyarı kapsamını ayrı gösteriyor. | Grafik erişilebilir bir saatlik listeyle desteklensin. Hava durumu kodu ile görsel dosyası arasındaki eşleştirme tek yerde dursun. | [Özellikler](https://github.com/breezy-weather/breezy-weather) · [Sağlayıcı matrisi](https://github.com/breezy-weather/breezy-weather/blob/main/docs/SOURCES.md) |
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

## Ekran ve widget davranışı

1. **Ana ekran.** Üstte konum, güncel sıcaklık ve okunabilir bir koşul etiketi. Altında en yakın yağış aralığı ve 24 saatlik grafik. Grafikte sıcaklık çizgisi ve yağış çubukları birlikte ilerler. Seçilen saat aralığının olasılığı ayrı bir etiket olarak gösterilir. Bir saat için %60 olasılık ile 1,2 mm beklenen miktar iki ayrı ölçüm olarak okunur.
2. **Tahmin ayrıntısı.** Grafikte veya saatlik listede bir saat seçildiğinde o saate ait yağış aralığı, sıcaklık ve varsa yağış türü gösterilir. Grafik renkleri kapatıldığında veya ekran okuyucuyla da ölçümler anlaşılabilir olmalı.
3. **Küçük ve geniş widget.** Küçük widget seçili konum, güncel koşul ve sonraki saatlik yağış olasılığıyla başlar. Geniş widget sonraki üç saat için sıcaklık, olasılık ve mm bilgisi verir. Yenileme düğmesi ağ isteğini tetikler. Kalan alana göre en önemli bilgiler seçilir ve widget’a dokununca doğru konum ayrıntısı açılır.
4. **Görseller.** İlk APK'da senin seçeceğin animasyon seti kullanılır. Saatlik koşul seçimi animasyonu da değiştirebilir. Şiddetli hava kodu için doğru metin ve sabit ikon korunur. Saatlik görselin konsepti Yr örneğine dayanır, çizimler ve arayüz Weather_APP’e özgü hazırlanır. [Yr](https://apps.apple.com/us/app/yr/id490989206)

### İleri özellikler için yayın ölçütleri

| Özellik | Gereken doğrulama |
|---|---|
| **Yağış hatırlatması** | Kullanıcının seçtiği eşik, sessiz saat ve iptal davranışı tanımlansın. Güncellenmiş tahmin yağışı ertelerse eski bildirim tekrar etmesin. Bu bildirim uygulama tahminine dayanır. |
| **Dakika bazlı yakın tahmin** | Sağlayıcı, zaman çözünürlüğü, tahmin süresi ve bölgesel kapsam belgelenmeli. Türkiye’den ve başka pazarlardan örnek koordinatlarda sınanmalı. Veri yoksa saatlik görünümle devam edilmeli. |
| **Radar** | Katman kullanım ve dağıtım koşulları, kapsama, güncellik ve varsa önbellekleme sınırı doğrulanmalı. Gözlem ve gelecek model katmanları etiketlenmeli. İlk radar denemesi tek bir yağış katmanıyla yapılabilir. |
| **Resmî uyarılar** | Bölge için yetkili kaynak, olayın başlangıç/bitiş zamanı ve uyarı alanı görünür olmalı. Sonlanmış uyarılar kaldırılmalı. Kapsam dışı konumlarda uyarı verisinin bulunmadığı belirtilmeli. |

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
