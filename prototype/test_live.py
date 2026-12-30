"""Exercise the generated Android web assets with Open-Meteo-shaped responses."""
from datetime import datetime, timedelta
from pathlib import Path
import shutil
from urllib.parse import parse_qs, urlsplit
from zoneinfo import ZoneInfo

from playwright.sync_api import expect, sync_playwright


def forecast_fixture(zone, latitude, longitude):
    local_now = datetime.now(ZoneInfo(zone)).replace(hour=14, minute=20, second=0, microsecond=0)
    midnight = local_now.replace(hour=0, minute=0)
    hours = 168
    times = [int((midnight + timedelta(hours=i)).timestamp()) for i in range(hours)]
    next_hour = 15
    probability = [35] * hours
    probability[next_hour] = 34.6
    probability[next_hour + 1] = None
    amounts = [3.26] * hours
    amounts[next_hour + 1] = None
    conditions = [61] * hours
    conditions[31:42] = [2] * 11
    conditions[42:48] = [0] * 6
    conditions[48:55] = [3] * 7
    conditions[55:66] = [None] * 11
    return {
        "latitude": latitude, "longitude": longitude, "timezone": zone,
        "current": {"time": int(local_now.timestamp()), "temperature_2m": 19.2, "apparent_temperature": 17.4,
                    "weather_code": 1, "is_day": 1, "wind_speed_10m": 14.5, "wind_direction_10m": 225},
        "hourly": {
            "time": times, "temperature_2m": [18] * hours, "precipitation_probability": probability,
            "precipitation": amounts, "weather_code": conditions,
            "is_day": [int(7 <= i % 24 < 18) for i in range(hours)], "visibility": [12500] * hours,
            "wind_speed_10m": [11] * hours, "wind_direction_10m": [90] * hours,
            "apparent_temperature": [16.6] * hours, "wind_gusts_10m": [24.7] * hours,
        },
        "daily": {
            "time": times[::24], "precipitation_probability_max": [35, 63.6, None, 0, 75, 33, 8],
            "temperature_2m_min": [7, 6.6, 8, 5, 6, 4, 7],
            "temperature_2m_max": [20, 18.4, 19, 16, 17, 16, 19],
            "sunrise": times[7::24], "sunset": times[18::24],
        },
    }


def main():
    url = "https://appassets.androidplatform.net/index.html"
    html = Path(__file__).resolve().parent.parent / "android/build/assets/index.html"
    with sync_playwright() as playwright:
        binary = shutil.which("chromium")
        browser = playwright.chromium.launch(executable_path=binary, args=["--no-sandbox"] if binary else [])
        page = browser.new_page(
            viewport={"width": 360, "height": 800}, is_mobile=True, has_touch=True,
            geolocation={"latitude": 41.1234, "longitude": 28.5678}, permissions=["geolocation"],
        )
        page.clock.install()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route(url, lambda route: route.fulfill(path=html, content_type="text/html; charset=utf-8"))
        page.route("https://appassets.androidplatform.net/device-place?**",
                   lambda route: route.fulfill(json={"name": "Kadıköy", "country": "Türkiye"}))
        available = True
        requested = []
        long_city = "Çok Uzun Adlı Örnek Mahalle ve Şehir Merkezi"
        cities = {
            "Berlin": {"name": "Berlin", "country": "Almanya", "latitude": 52.52, "longitude": 13.405},
            "uzun": {"name": long_city, "country": "Türkiye", "latitude": 39.9, "longitude": 32.8},
        }

        def serve_forecast(route):
            query = parse_qs(urlsplit(route.request.url).query)
            latitude = float(query["latitude"][0])
            longitude = float(query["longitude"][0])
            requested.append((latitude, longitude))
            if not available:
                route.abort()
                return
            assert query["timeformat"] == ["unixtime"]
            assert {"wind_speed_10m", "apparent_temperature", "wind_gusts_10m"} <= set(query["hourly"][0].split(","))
            assert "precipitation_probability_max" in query["daily"][0]
            assert "apparent_temperature" in query["current"][0].split(",")
            zone = "Europe/Berlin" if latitude == 52.52 else "Europe/Istanbul"
            route.fulfill(json=forecast_fixture(zone, latitude, longitude),
                          headers={"Access-Control-Allow-Origin": "*"})

        def serve_search(route):
            name = parse_qs(urlsplit(route.request.url).query)["name"][0]
            route.fulfill(json={"results": [cities[name]]}, headers={"Access-Control-Allow-Origin": "*"})

        page.route("https://api.open-meteo.com/v1/forecast?**", serve_forecast)
        page.route("https://geocoding-api.open-meteo.com/v1/search?**", serve_search)
        page.goto(url)
        expect(page.locator("#live-status")).to_contain_text("Son güncelleme")
        expect(page.locator("#location-name")).to_have_text("Kadıköy, Türkiye")
        assert requested == [(41.1234, 28.5678)]
        expect(page.locator(".location svg")).to_have_count(0)
        expect(page.locator(".live-actions button")).to_have_count(1)
        assert page.locator(".live-actions button").evaluate_all(
            "buttons => buttons.every(button => getComputedStyle(button).borderTopWidth === '0px')"
        )
        expect(page.get_by_text("Hava kodu ayrıntısı", exact=True)).to_have_count(0)
        expect(page.locator(".hero .temp")).to_have_text("19°C")
        expect(page.locator(".hero .condition")).to_have_text("Çoğunlukla Açık · 17°C")
        page.evaluate("hours[0].apparent_temperature = null; updateHour()")
        expect(page.locator(".hero .condition")).to_have_text("Çoğunlukla Açık")
        page.evaluate("hours[0].apparent_temperature = 17.4; updateHour()")
        expect(page.locator(".hero .metrics p").first).to_have_text("Yağış %35 · 3.3 mm")
        expect(page.locator(".hero .wind-summary")).to_have_text("Rüzgar 15 km/sa · Güneybatı")
        expect(page.locator("#chart-rain-summary")).to_have_text("Yağış ihtimali %35, beklenen yağış 3.3 mm")
        expect(page.locator("#visibility-value")).to_have_text("13 km")
        expect(page.locator("#visibility .glyph")).to_be_visible()
        expect(page.get_by_text("Görüş mesafesi", exact=True)).to_have_count(0)
        expect(page.get_by_text("Saatlik görünüm", exact=True)).to_have_count(0)
        expect(page.get_by_text("Yerel saat", exact=True)).to_have_count(0)
        first_day = page.locator(".daily-list li").first
        expect(first_day.locator(".daily-rain")).to_have_text("%64")
        expect(first_day.locator(".daily-phase").nth(0)).to_have_attribute("aria-label", "Gündüz: Parçalı bulutlu")
        expect(first_day.locator(".daily-phase").nth(1)).to_have_attribute("aria-label", "Gece: Kapalı")
        expect(first_day.locator(".daily-range")).to_have_text("7°18°")
        assert first_day.locator(".daily-row").evaluate("""row => Array.from(row.children).slice(1).map(el => el.className)""") == [
            "daily-rain", "daily-phase", "daily-phase", "daily-range"
        ]
        expect(page.locator(".daily-list .daily-rain").nth(1)).to_have_text("—")
        expect(page.locator(".daily-list li").nth(1).locator(".daily-phase").nth(0)).to_have_attribute(
            "aria-label", "Gündüz: Veri yok"
        )
        expect(page.get_by_text("En düşük / En yüksek", exact=True)).to_have_count(0)
        expect(page.locator("#daily-forecast .daily-head")).to_have_count(0)
        expect(page.get_by_role("button", name="İkonlar", exact=True)).to_have_count(0)
        expect(page.locator("#sky-today .sky-times time").nth(2)).to_have_text("07:00")
        moon = page.locator("#sky-today .sky-phase img")
        assert moon.evaluate("img => img.decode().then(() => img.naturalWidth)") > 0
        expect(page.locator(".daily-list li")).to_have_count(5)
        first_day.locator(".daily-row").click()
        detail = page.locator("#day-details")
        expect(detail).to_be_visible()
        expect(detail.locator("tbody tr")).to_have_count(24)
        first_hour = detail.locator("tbody tr").first
        expect(first_hour.locator("time")).to_have_text("00:00")
        expect(first_hour.locator("td")).to_have_text(["18°", "17°", "25 km/sa"])
        detail.get_by_role("button", name="Kapat").click()
        expect(detail).to_be_hidden()
        expect(page.locator(".hour")).to_have_count(24)
        page.locator("[data-hour='2']").click()
        expect(page.locator("#chart-rain-summary")).to_have_text("Yağış ihtimali —, beklenen yağış —")
        assert page.locator(".chart").evaluate("element => !element.outerHTML.includes('NaN')")

        for name, option in [("Berlin", "Berlin · Almanya"), ("uzun", f"{long_city} · Türkiye")]:
            page.get_by_role("button", name="Konum ekle ve yönet", exact=True).click()
            expect(page.get_by_role("searchbox")).to_be_hidden()
            page.get_by_role("button", name="Yeni konum ekle", exact=True).click()
            page.get_by_role("searchbox").fill(name)
            page.get_by_role("button", name="Ara", exact=True).click()
            page.get_by_role("button", name=option, exact=True).click()
            expect(page.locator("#live-status")).to_contain_text("Son güncelleme")

        expect(page.locator("#location-name")).to_have_text(f"{long_city}, Türkiye")
        expect(page.locator(".location")).to_have_class("location is-overflowing")
        assert page.locator("#location-name").evaluate("""el => {
            const style = getComputedStyle(el);
            return style.textOverflow === 'ellipsis' && style.whiteSpace === 'nowrap';
        }""")
        page.get_by_role("button", name="Konum ekle ve yönet", exact=True).click()
        expect(page.get_by_role("button", name=f"{long_city} · Türkiye", exact=True)).to_have_attribute("aria-pressed", "true")
        page.get_by_role("button", name="Berlin · Almanya", exact=True).click()
        expect(page.locator("#location-name")).to_have_text("Berlin, Almanya")
        expect(page.locator("#live-status")).to_contain_text("Son güncelleme")
        expect(page.get_by_role("button", name="Yenile", exact=True)).to_have_count(0)
        request_count = len(requested)
        page.locator("[data-hour='2']").click()
        page.clock.fast_forward(300000)
        expect(page.locator("#live-status")).to_contain_text("Son güncelleme")
        assert requested[request_count:] == [(52.52, 13.405)]
        expect(page.locator("[data-hour='2']")).to_have_attribute("aria-pressed", "true")
        page.get_by_role("button", name="Widget", exact=True).click()
        expect(page.locator(".widget-small .widget-city")).to_have_text("Berlin")
        expect(page.locator(".widget-feels")).to_have_text("· 17°C")
        expect(page.locator(".widget-hours .widget-hour")).to_have_count(3)
        expect(page.get_by_text("Küçük · 2 × 1", exact=True)).to_be_visible()
        def widget_colors():
            return page.locator(".widget-box").evaluate_all(
                "boxes => boxes.map(box => getComputedStyle(box).backgroundColor)"
            )
        initial_color = page.locator("body").evaluate("body => getComputedStyle(body).backgroundColor")
        assert widget_colors() == [initial_color, initial_color]
        page.get_by_role("button", name="Tahmin", exact=True).click()
        page.locator("[data-hour='4']").click()
        page.get_by_role("button", name="Widget", exact=True).click()
        night_color = page.locator("body").evaluate("body => getComputedStyle(body).backgroundColor")
        assert night_color != initial_color
        assert widget_colors() == [night_color, night_color]

        available = False
        page.reload()
        expect(page.locator("#live-status")).to_contain_text("Son kayıt")
        expect(page.locator("#location-name")).to_have_text("Berlin, Almanya")
        expect(page.locator(".hero .temp")).to_have_text("19°C")
        page.get_by_role("button", name="Konum ekle ve yönet", exact=True).click()
        page.get_by_role("button", name=f"{long_city} · Türkiye", exact=True).click()
        expect(page.locator("#live-status")).to_contain_text("Son kayıt")
        expect(page.locator("#location-name")).to_have_text(f"{long_city}, Türkiye")
        page.get_by_role("button", name="Konum ekle ve yönet", exact=True).click()
        page.get_by_role("button", name=f"{long_city} konumunu sil", exact=True).click()
        expect(page.get_by_role("button", name=f"{long_city} · Türkiye", exact=True)).to_have_count(0)
        expect(page.get_by_role("button", name="Berlin · Almanya", exact=True)).to_have_attribute("aria-pressed", "true")
        expect(page.locator("#location-name")).to_have_text("Berlin, Almanya")
        page.reload()
        page.get_by_role("button", name="Konum ekle ve yönet", exact=True).click()
        expect(page.get_by_role("button", name=f"{long_city} · Türkiye", exact=True)).to_have_count(0)
        page.evaluate("localStorage.clear()")
        page.reload()
        expect(page.locator("#live-status")).to_contain_text("Tahmin alınamadı")
        expect(page.locator(".hero")).to_have_count(0)
        assert not errors, errors

        available = True
        denied = browser.new_page()
        denied.route(url, lambda route: route.fulfill(path=html, content_type="text/html; charset=utf-8"))
        denied.route("https://api.open-meteo.com/v1/forecast?**", serve_forecast)
        denied.goto(url)
        expect(denied.locator("#live-status")).to_contain_text("Konum izni verilmedi · Son güncelleme")
        expect(denied.locator("#location-name")).to_have_text("İstanbul, Türkiye")
        assert requested[-1] == (41.0082, 28.9784)
        android = browser.new_page(user_agent="Mozilla/5.0 WeatherAPP/Android")
        android.route(url, lambda route: route.fulfill(path=html, content_type="text/html; charset=utf-8"))
        android.route("https://appassets.androidplatform.net/device-place?**", lambda route: route.fulfill(json={}))
        android.route("https://api.open-meteo.com/v1/forecast?**", serve_forecast)
        android.add_init_script("""
          window.addEventListener('load', () => {
            const channel = new MessageChannel();
            window.nativeRequests = [];
            channel.port1.onmessage = event => {
              window.nativeRequests.push(event.data);
              if (event.data !== 'locate') return;
              const value = window.mockDeviceError
                ? {error: window.mockDeviceError} : {latitude: 38.4127, longitude: 27.1384};
              channel.port1.postMessage(JSON.stringify(value));
            };
            window.postMessage('weather-app-location', location.origin, [channel.port2]);
          });
        """)
        android.goto(url)
        expect(android.locator("#live-status")).to_contain_text("Son güncelleme")
        expect(android.locator("#location-name")).to_have_text("Cihaz konumu")
        assert requested[-1] == (38.4127, 27.1384)
        android.wait_for_function("""() => window.nativeRequests.some(message =>
            message.startsWith('{') && JSON.parse(message).action === 'widget-forecast' &&
            JSON.parse(message).hours.length === 4 && JSON.parse(message).hours[0].apparent_temperature === 17.4 &&
            JSON.parse(message).place.latitude === 38.4127)""")
        android.wait_for_function("""() => window.nativeRequests.some(message =>
            message.startsWith('{') && JSON.parse(message).action === 'widget-theme' &&
            JSON.parse(message).weather_code === 1 && JSON.parse(message).is_day === 1)""")
        android.locator("[data-hour='4']").click()
        android.wait_for_function("""() => window.nativeRequests.some(message =>
            message.startsWith('{') && JSON.parse(message).action === 'widget-theme' &&
            JSON.parse(message).is_day === 0)""")
        android.get_by_role("button", name="Widget", exact=True).click()
        android.get_by_role("button", name="Küçük widget ekle", exact=True).click()
        android.get_by_role("button", name="Geniş widget ekle", exact=True).click()
        android.wait_for_function("""() => ['pin-small-widget', 'pin-wide-widget']
            .every(action => window.nativeRequests.includes(action))""")
        android.evaluate("window.mockDeviceError = 'disabled'")
        android.get_by_role("button", name="Konum ekle ve yönet", exact=True).click()
        android.get_by_role("button", name="Cihaz konumu", exact=True).click()
        expect(android.locator("#live-status")).to_contain_text("Telefonda konum kapalı · Son kayıt")
        browser.close()
    print("PASS live forecast, moon phase, timezone, location search, cache and failure states")


if __name__ == "__main__":
    main()
