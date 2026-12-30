# Weather APP

Türkçe Android hava durumu uygulaması. Open-Meteo ile şehir veya koordinat seçimi, saatlik sıcaklık ve yağış grafiği, rüzgâr, görüş mesafesi ve beş günlük tahmin sunar.

## Android’e yükle

[En son APK’yı GitHub’dan indir](https://github.com/HMA-GR/Weather_APP/releases/latest/download/Weather-APP.apk). Android 8.0 veya üzerindeki telefonda indirilen APK’yı aç. Android isterse indirmeyi açan tarayıcı veya dosya yöneticisi için uygulama yükleme iznini ver. Uygulama izin verilirse telefon konumunu kullanır. Konum ikonundan **+** ile yeni yer ekleyebilir, kayıtlı yerleri seçebilir veya silebilirsin.

Tahmin ve şehir araması için internet bağlantısı gerekir. Uygulama ön plandayken tahmin beş dakikada bir otomatik yenilenir. Beş günlük listede güne dokunarak hissedilen sıcaklık ve rüzgar hamleleri dahil saatlik ayrıntıları açabilirsin. Bağlantı kesilirse son başarılı tahmin güncelleme saatiyle gösterilir. Ana ekrana eklemek için uygulamada **Widget** sekmesinden küçük 2 × 1 veya geniş 4 × 2 widget’ı seç. Alternatif olarak Android ana ekranına basılı tutup **Widget’lar → Weather APP** menüsünü aç. İki boyut da uygulamada seçili konumu izler.

## Kaynağı değiştir ve yeniden derle

- Android kabuğu ve paketleme komutu [android/](android/) klasöründe.
- Ortak arayüz, Open-Meteo bağlantısı ve Meteocons ikonları [prototype/](prototype/) klasöründe. `python3 prototype/build.py` çevrimdışı tasarım prototipini üretir.
- İki sürümün farkları, yerel doğrulama ve imzalama adımları [Android derleme belgesinde](android/README.md).
- Ürün araştırması [Hava durumu uygulamaları karşılaştırması](docs/hava-durumu-uygulamalari-raporu.md) dosyasında.
