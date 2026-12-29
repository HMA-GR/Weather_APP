"""Exercise the generated Android web assets with Open-Meteo-shaped responses."""
from datetime import datetime, timedelta
from pathlib import Path
import re
import shutil
from zoneinfo import ZoneInfo

from playwright.sync_api import expect, sync_playwright


def forecast_fixture(zone, latitude, longitude):
    local_now = datetime.now(ZoneInfo(zone)).replace(hour=14, minute=20, second=0, microsecond=0)
    midnight = local_now.replace(hour=0, minute=0)
    hours = 168
    times = [int((midnight + timedelta(hours=i)).timestamp()) for i in range(hours)]
    next_hour = 15
    probability = [35] * hours
    probability[next_hour] = 0
    probability[next_hour + 1] = None
    amounts = [0.8] * hours
    amounts[next_hour + 1] = None
    return {
        "latitude": latitude, "longitude": longitude, "timezone": zone,
        "current": {"time": int(local_now.timestamp()), "temperature_2m": 19.2,
                    "weather_code": 61, "is_day": 1, "wind_speed_10m": 14, "wind_direction_10m": 225},
        "hourly": {
            "time": times, "temperature_2m": [18] * hours, "precipitation_probability": probability,
            "precipitation": amounts, "weather_code": [61] * hours,
            "is_day": [int(7 <= i % 24 < 18) for i in range(hours)], "visibility": [12000] * hours,
            "wind_speed_10m": [11] * hours, "wind_direction_10m": [90] * hours,
        },
        "daily": {
            "time": times[::24], "weather_code": [2, 3, 61, 1, 0, 80, 3],
            "temperature_2m_min": [7, 6, 8, 5, 6, 4, 7],
            "temperature_2m_max": [20, 18, 19, 16, 17, 16, 19],
            "sunrise": times[7::24], "sunset": times[18::24],
        },
    }


def main():
    url = "https://appassets.androidplatform.net/index.html"
    html = Path(__file__).resolve().parent.parent / "android/build/assets/index.html"
    with sync_playwright() as playwright:
        binary = shutil.which("chromium")
        browser = playwright.chromium.launch(executable_path=binary, args=["--no-sandbox"] if binary else [])
        page = browser.new_page(viewport={"width": 360, "height": 800}, is_mobile=True, has_touch=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route(url, lambda route: route.fulfill(path=html, content_type="text/html; charset=utf-8"))
        available = True

        def serve_forecast(route):
            if not available:
                route.abort()
                return
            berlin = "latitude=52.52" in route.request.url
            assert "timeformat=unixtime" in route.request.url
            assert "wind_speed_10m" in route.request.url
            result = forecast_fixture("Europe/Berlin", 52.52, 13.405) if berlin else                 forecast_fixture("Europe/Istanbul", 41.0082, 28.9784)
            route.fulfill(json=result, headers={"Access-Control-Allow-Origin": "*"})

        page.route("https://api.open-meteo.com/v1/forecast?**", serve_forecast)
        page.route("https://geocoding-api.open-meteo.com/v1/search?**",
                   lambda route: route.fulfill(json={"results": [
                       {"name": "Berlin", "country": "Almanya", "latitude": 52.52, "longitude": 13.405}
                   ]}, headers={"Access-Control-Allow-Origin": "*"}))
        page.goto(url)
        expect(page.locator("#live-status")).to_contain_text("Son güncelleme")
        expect(page.locator(".hero .temp")).to_have_text("19,2°C")
        expect(page.locator(".hero .wind-summary")).to_have_text("Rüzgar 14 km/sa · Güneybatı")
        expect(page.locator("#chart-rain-summary")).to_have_text("Yağış ihtimali %0, beklenen yağış 0,8 mm")
        expect(page.locator("#visibility-value")).to_have_text("12 km")
        expect(page.locator("#sky-today .sky-times time").nth(2)).to_have_text("07:00")
        moon = page.locator("#sky-today .sky-phase img")
        assert moon.evaluate("img => img.decode().then(() => img.naturalWidth)") > 0
        expect(page.locator(".daily-list li")).to_have_count(5)
        expect(page.locator(".hour")).to_have_count(24)
        page.locator("[data-hour='2']").click()
        expect(page.locator("#chart-rain-summary")).to_have_text("Yağış ihtimali —, beklenen yağış —")
        assert page.locator(".chart").evaluate("element => !element.outerHTML.includes('NaN')")

        page.get_by_role("button", name="Konum", exact=True).click()
        page.get_by_role("searchbox").fill("Berlin")
        page.get_by_role("button", name="Ara", exact=True).click()
        page.get_by_role("button", name="Berlin · Almanya").click()
        expect(page.locator("#location-name")).to_have_text("Berlin, Almanya")
        expect(page.locator("#live-status")).to_contain_text("Son güncelleme")
        page.get_by_role("button", name="Widget", exact=True).click()
        expect(page.locator(".widget-small .widget-city")).to_have_text("Berlin")
        expect(page.locator(".widget-hours .widget-hour")).to_have_count(3)

        available = False
        page.reload()
        expect(page.locator("#live-status")).to_contain_text("Son kayıt")
        expect(page.locator("#location-name")).to_have_text("Berlin, Almanya")
        expect(page.locator(".hero .temp")).to_have_text("19,2°C")
        page.evaluate("localStorage.clear()")
        page.reload()
        expect(page.locator("#live-status")).to_contain_text("Tahmin alınamadı")
        expect(page.locator(".hero")).to_have_count(0)
        assert not errors, errors
        browser.close()
    print("PASS live forecast, moon phase, timezone, location search, cache and failure states")


if __name__ == "__main__":
    main()
