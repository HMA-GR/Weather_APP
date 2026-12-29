# Weather APP

Türkçe Android hava durumu uygulaması. Open-Meteo ile şehir veya koordinat seçimi, saatlik sıcaklık ve yağış grafiği, rüzgâr, görüş mesafesi ve beş günlük tahmin sunar.

## Android’e yükle

[En son APK’yı GitHub’dan indir](https://github.com/HMA-GR/Weather_APP/raw/refs/heads/main/downloads/Weather-APP.apk). Android 8.0 veya üzerindeki telefonda indirilen APK’yı aç. Android isterse indirmeyi açan tarayıcı veya dosya yöneticisi için uygulama yükleme iznini ver. Uygulama izin verilirse telefon konumunu kullanır. Konum ikonundan **+** ile başka yerler ekleyebilir, ok ikonundan kayıtlı konumlar arasında geçebilirsin.

Tahmin ve şehir araması için internet bağlantısı gerekir. Bağlantı kesilirse son başarılı tahmin güncelleme saatiyle gösterilir. Uygulamadaki Widget sekmesi, sistem ana ekranı bileşenlerinin canlı verili önizlemesidir.

## Kaynağı değiştir ve yeniden derle

- Android kabuğu ve paketleme komutu [android/](android/) klasöründe.
- Ortak arayüz, Open-Meteo bağlantısı ve Meteocons ikonları [prototype/](prototype/) klasöründe. `python3 prototype/build.py` çevrimdışı tasarım prototipini üretir.
- İki sürümün farkları, yerel doğrulama ve imzalama adımları [Android derleme belgesinde](android/README.md).
- Ürün araştırması [Hava durumu uygulamaları karşılaştırması](docs/hava-durumu-uygulamalari-raporu.md) dosyasında.
