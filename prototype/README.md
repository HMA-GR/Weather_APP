# Weather_APP tasarım prototipi

Android telefon ekranları için Türkçe bir web prototipi. İstanbul’a ait örnek verilerle üç ekranı deneyebilirsin.

- **Tahmin** ekranında kartlara veya grafiğe dokunarak saat seç. Sağ üstteki **Senaryo** menüsünde 11 koşulun gündüz ve gece örnekleri var. Saat değiştikçe seçilen saate ait koşul, ikon, ölçümler ve palet güncellenir. Üst kartta Yağış satırı ihtimali ve beklenen miktarı birleştirir. İhtimal %0 ise üst kart ve grafik özeti 0 mm gösterir. Rüzgar satırı, seçili saat için veri varsa hızı km/sa olarak ve yönü pusula adıyla gösterir. Grafiğin altında Meteocons ikonuyla bugünkü ay evresi ve ay/güneş doğuş ve batış saatleri, sonraki 5 günün tahmini ve seçili saat için veri varsa görüş mesafesi yer alır. Tarihler İstanbul takvimine göre gösterilir. Hava ve astronomi değerleri örnek veridir.
- **İkonlar** ekranında animasyonları gündüz ve gece önizle. Çoğunlukla açık koşulunda gündüz ve gece küçük bulutlu ikon kullanılır. Donan yağmur iki kar tanesi ve iki yağmur damlasıyla, kar sağanağı açık renkli bulutla gösterilir. Sistem hareketi azaltacak şekilde ayarlandığında sabit ikonlar kullanılır.
- **Widget** ekranındaki 2 × 1 taslak konumu, güncel sıcaklığı, büyük sabit ikonu ve koşulun yanında hissedilen sıcaklığı gösterir. Geniş taslak sonraki üç saatin sıcaklığını, yağış ihtimalini ve yağış miktarını sabit ikonlarla gösterir. Prototip adresinin sonuna `#widget` ekleyerek doğrudan bu ekranı açabilirsin.

## Tek dosyayı yeniden aç

GitHub’da [weather-app.html](weather-app.html) dosyasını açıp **Download raw file** düğmesiyle indir. İndirdiğin HTML dosyasını Chrome veya başka bir güncel tarayıcıda aç. CSS, JavaScript ve SVG ikonlar dosyanın içinde bulunur. Dosyayı çevrimdışı kullanabilir ve başka bir klasöre taşıyabilirsin.

## Cloud’da çalıştır

Depoyu Cloud çalışma alanında aç, main dalını getir ve depo kökünden sunucuyu başlat.

~~~sh
git switch main
git pull --ff-only
python -m http.server 3000 --bind 0.0.0.0
~~~

Cloud ortamında **Edit Environment → HTTP Previews** altında 3000 portu tanımlıysa bu portun önizleme bağlantısında `/prototype/` yolunu aç. Tek dosyalık sürüm aynı sunucuda `/prototype/weather-app.html` yolunda. Yeni bir Cloud oturumunda sunucuyu aynı komutla yeniden başlatabilirsin.

## Kaynak ve yeniden derleme

- `index.html`, `styles.css`, `data.js` ve `app.js` prototipin kaynaklarıdır.
- `python prototype/build.py` komutu `prototype/weather-app.html` dosyasını yerel kaynaklardan yeniden oluşturur.
- Saatlik örnekler Open-Meteo alan adlarını kullanır. `weather_code`, `temperature_2m`, `precipitation_probability`, `precipitation`, `wind_speed_10m`, `wind_direction_10m` ve `is_day` saatlik kayıtta korunur. **Hava kodu ayrıntısı** ham kodu ve WMO anlamını gösterir. Grafiğin sol eksenindeki miktar ilgili saatte biten bir saatlik aralık için mm cinsindendir. Kar senaryolarında da toplam yağışın su eşdeğeri gösterilir. Yağış ihtimali yüzde olarak ayrı görünür. [Open-Meteo Forecast API](https://open-meteo.com/en/docs)
- İkonlar Meteocons Filled, `@meteocons/svg` ve `@meteocons/svg-static` 0.1.0 paketlerindendir. Çoğunlukla açık, tek damlalı yağmur, tek taneli kar ve üç taneli kar sağanağı Filled kaynaklarından uyarlanmıştır. Donan yağmur için Filled Sleet kullanılır. MIT lisansı `icons/LICENSE` ve tek dosyalık HTML içinde yer alır. [Meteocons kaynak deposu](https://github.com/basmilius/weather-icons)

## Arka plan paletleri

Arka plan rengi ekranda gösterilen Meteocons Filled ikonunun dolgu veya çizgi renklerinden türetilir. Gündüz ikon rengi beyaza, gece kömür grisine karışır. Açık ve koyu tonlar metin kontrastına göre ayarlanır.

| Koşul | İkondan alınan renk ve gerekçe |
| --- | --- |
| Açık | Gündüz altın sarısı güneş (#F8AF18), gece mavi hilal (#72B9D5). |
| Çoğunlukla açık ve parçalı bulutlu | Güneş veya hilal rengi ile bulutun soğuk beyazı (#E6EFFC) karışır. Küçük bulutta güneş veya hilal, parçalı bulutluda bulut daha baskındır. |
| Kapalı ve sis | Kapalıda bulutun soğuk beyazı (#E6EFFC), siste çizgilerin gri mavisi (#D6DFE9) kullanılır. Hava ikonunun açık çizgilerini göstermek için ana kartın zemini az miktarda koyulaştırılır. |
| Yağmur ve sağanak | Yağmurda tek damlanın mavisi (#1475D9) bulut beyazıyla yumuşar. Sağanakta daha doygun damla mavisi (#0A5AD4) baskındır. |
| Donan yağmur | Mavi damla ile açık mavi kar tanesi (#86C3DB), ikondaki karışık taneleri arka plana taşır. |
| Kar ve kar sağanağı | Bir kar tanesinde bulut beyazı, üç tanede kar tanesinin buz mavisi (#86C3DB) daha baskındır. |
| Gök gürültülü fırtına | Damla mavisi ana paleti belirler. Şimşeğin kehribarı (#F6A823) ikon çevresinde küçük bir ışık alanı oluşturur. |

## Tarayıcı testi

Python Playwright ve Chromium ile test edilir. Depo kökünde 3000 portundaki sunucu çalışırken aşağıdaki komutu çalıştır. İstersen test edilecek kaynak URL’yi komutun sonuna ekleyebilirsin.

~~~sh
python prototype/test_prototype.py
~~~

Test, 360 ve 412 piksel telefon genişliklerinde sekmeleri, grafiği ve saat seçimini, 22 paleti ve metin kontrastını, animasyonlu ikonları, grafik altındaki tahmin bölümlerini ve sabit widget ikonlarını denetler. Tek dosyayı yalıtılmış bir klasörde, tarayıcının ağı kapalıyken açar. Yönetilen Chromium yerel dosya adresini engellerse test aynı dosyanın içeriğini tarayıcıya bellekten verir ve başka kaynak isteği olmadığını doğrular.
