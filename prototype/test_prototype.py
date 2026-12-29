"""Smoke-test the prototype in Chromium (Python Playwright required)."""
from pathlib import Path
import re
import shutil
import sys
from tempfile import TemporaryDirectory
from xml.etree import ElementTree

from playwright.sync_api import Error, expect, sync_playwright

ROOT = Path(__file__).resolve().parent
WIDTHS = (360, 412)


def verify_icons():
    for name, flakes, duration in (
        ("snow-single", 1, "2.8s"),
        ("snow-flurry", 3, "1s"),
    ):
        animated = ElementTree.parse(ROOT / f"icons/animation/{name}.svg")
        particles = [node for node in animated.iter() if node.get("id", "").startswith("Snowflake ")]
        assert len(particles) == flakes and all(
            node.find("{*}animateTransform").get("dur") == duration for node in particles
        )
        cloud = next(node for node in animated.iter() if node.get("id") == "Cloud_2")
        assert cloud.get("stroke") == "#E6EFFC"
    drizzle = ElementTree.parse(ROOT / "icons/animation/drizzle.svg")
    drops = [node for node in drizzle.iter() if node.get("id", "").startswith("Raindrop ")]
    assert len(drops) == 1 and drops[0].find("{*}animateTransform").get("dur") == "2.8s"
    for mode in ("animation", "static"):
        sleet = ElementTree.parse(ROOT / f"icons/{mode}/mixed-grains.svg")
        for kind in ("Snowflake ", "Raindrop "):
            particles = [node for node in sleet.iter() if node.get("id", "").startswith(kind)]
            assert len(particles) == 2
            if mode == "animation":
                assert all(node.find("{*}animateTransform").get("values") == "0 0;0 20" for node in particles)
    for phase, shape in (("day", "Sun"), ("night", "Moon")):
        icon = ElementTree.parse(ROOT / f"icons/animation/mostly-clear-{phase}.svg")
        parents = {child: parent for parent in icon.iter() for child in parent}
        sky = next(node for node in icon.iter() if node.get("id") == shape)
        cloud = next(node for node in icon.iter() if node.get("id") == "Clouds")
        assert "scale(.45)" in parents[cloud].get("transform")
        assert re.search(r"scale\([12]\.\d+\)", parents[sky].get("transform"))
    for path in (ROOT / "icons/static").glob("*.svg"):
        assert not any(node.tag.split("}")[-1].startswith("animate") for node in ElementTree.parse(path).iter())


def readable(page):
    # WCAG contrast for body text, secondary text and active accents.
    return page.evaluate("""() => {
      const app = document.querySelector('.app');
      const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
      function luminance(color) {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const channels = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3)
          .map(value => value / 255)
          .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
        return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
      }
      const style = getComputedStyle(app);
      const l = name => luminance(style.getPropertyValue('--' + name).trim());
      return [['ink','hero'], ['muted','hero'], ['muted','bg'], ['muted','panel'],
              ['accent','selection'], ['accent','panel']].every(([a,b]) =>
        (Math.max(l(a),l(b)) + .05) / (Math.min(l(a),l(b)) + .05) >= 4.5);
    }""")


def flows(page):
    expect(page.locator("#hour-hero h1")).to_have_text("Yağmur")
    expect(page.locator("[data-hour]")).to_have_count(24)
    assert page.locator(".hour").first.evaluate("el => getComputedStyle(el).borderTopWidth") == "0px"
    assert page.locator(".hour").first.evaluate("el => getComputedStyle(el).backgroundColor") == "rgba(0, 0, 0, 0)"
    expect(page.locator("#sky-today .sky-phase strong")).to_have_text("İlk dördün")
    phase_icon = page.locator("#sky-today .sky-phase img")
    expect(phase_icon).to_have_attribute("src", re.compile(r"icons/static/moon-first-quarter\.svg|^data:"))
    assert phase_icon.evaluate("img => img.decode().then(() => img.naturalWidth)") > 0
    expect(page.get_by_text(re.compile(r"Ayın evresi|Bugün gökyüzü|Sonraki 5 gün", re.I))).to_have_count(0)
    rain_summary = page.locator("#chart-rain-summary")
    expect(rain_summary).to_have_text("Yağış ihtimali %72, beklenen yağış 2.4 mm")
    wind = page.locator("#hour-hero .wind-summary")
    expect(wind).to_have_text("Rüzgar 14 km/sa · Kuzeydoğu")
    page.evaluate("hours[0].wind_direction_10m = null; updateHour()")
    expect(wind).to_have_text("Rüzgar 14 km/sa")
    page.evaluate("hours[0].wind_speed_10m = null; updateHour()")
    expect(wind).to_have_count(0)
    page.evaluate("hours[0].wind_speed_10m = 0; hours[0].wind_direction_10m = 45; updateHour()")
    expect(wind).to_have_text("Rüzgar 0 km/sa")
    page.evaluate("hours[0].wind_speed_10m = 14; updateHour()")
    expect(page.locator("#sky-today .sky-times time")).to_have_count(4)
    expect(page.locator(".daily-list li").first.locator(".daily-rain")).to_have_text("%72")
    expect(page.locator(".daily-list li").first.locator(".daily-phase")).to_have_count(2)
    expect(page.get_by_text("En düşük / En yüksek", exact=True)).to_have_count(0)
    dates = page.locator(".daily-list time").evaluate_all("els => els.map(el => el.dateTime)")
    assert dates == page.evaluate("Array.from({length: 5}, (_, index) => demoDate(index + 1))")
    expect(page.locator("#visibility-value")).to_have_text("8 km")
    assert page.evaluate("""() => ['.chart-card','#sky-today','#daily-forecast','#visibility']
        .map(selector => document.querySelector(selector).getBoundingClientRect().top)
        .every((top, index, tops) => index === 0 || top > tops[index - 1])""")
    page.evaluate("hours[0].visibility = null; updateHour()")
    expect(page.locator("#visibility")).to_be_hidden()
    page.evaluate("hours[0].visibility = 7500; updateHour()")
    expect(page.locator(".chart-key")).to_have_text(re.compile(r"Yağış \(mm\).*Sıcaklık \(°C\)", re.S))
    assert page.locator(".chart .column").count() == 24
    expect(page.get_by_text("24 saatlik tahmin", exact=True)).to_have_count(0)
    expect(page.locator(".hero-icon")).to_have_attribute("src", re.compile(r"animation/drizzle|^data:"))
    hero = page.locator(".hero-icon")
    hero.evaluate("(img) => img.decode()")
    first = hero.screenshot(animations="allow")
    page.wait_for_timeout(420)
    assert first != hero.screenshot(animations="allow"), "hero icon pixels should animate"
    page.locator("[data-hour='3']").click()
    expect(page.locator("[data-hour='3']")).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#hour-hero .temp")).to_have_text("18°C")
    hero_card = page.locator("#hour-hero")
    expect(hero_card.locator(".metrics p").first).to_have_text("Yağış %68 · 0.6 mm")
    expect(hero_card.locator(".metrics p")).to_have_count(2)
    expect(rain_summary).to_have_text("Yağış ihtimali %68, beklenen yağış 0.6 mm")
    expect(wind).to_have_text("Rüzgar 15 km/sa · Güneydoğu")
    assert hero_card.locator(".metrics p").first.evaluate("p => getComputedStyle(p).borderTopWidth") == "0px"
    assert hero_card.evaluate("el => getComputedStyle(el, '::before').content") == "none"
    assert hero_card.evaluate("el => getComputedStyle(el, '::after').content") == "none"
    expect(hero_card).not_to_have_text(re.compile("Bugün|Gündüz|Gece|17:00"))
    expect(page.get_by_text("Hava kodu ayrıntısı", exact=True)).to_have_count(0)
    chart = page.locator(".chart")
    width = chart.bounding_box()["width"]
    chart.click(position={"x": round(width * (30 + 4.5 * 260 / 24) / 322), "y": 40})
    expect(page.locator("[data-hour='4']")).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#hour-hero h1")).to_have_text("Kapalı")
    expect(page.locator("#app")).to_have_attribute("data-night", "true")

    palettes = set()
    for phase in ("day", "night"):
        for code in (0, 1, 2, 3, 45, 61, 66, 71, 80, 85, 95):
            page.locator("#open-scenarios").click()
            page.locator(f"[data-scenario-phase='{phase}']").click()
            selected = page.locator(f"[data-scenario='{code}']")
            name = selected.inner_text()
            selected.click()
            expect(page.locator("#hour-hero h1")).to_have_text(name)
            expect(page.locator("#app")).to_have_attribute("data-night", str(phase == "night").lower())
            assert page.locator(".hero-icon").evaluate("img => img.decode().then(() => img.naturalWidth)") > 0
            assert readable(page), f"Low contrast for {code} {phase}"
            gradient = page.locator("#app").evaluate("el => getComputedStyle(el).backgroundImage")
            palettes.add(gradient)
            if code == 0:
                expect(hero_card.locator(".metrics p").first).to_have_text("Yağış %0 · 0 mm")
                expect(hero_card.locator(".metrics p")).to_have_count(2)
                expect(wind).to_be_visible()
                expect(rain_summary).to_have_text("Yağış ihtimali %0, beklenen yağış 0 mm")
            if code == 1:
                expect(page.locator("#app")).to_have_attribute("data-weather-icon", f"mostly-clear-{phase}")
            if code == 45:
                assert page.evaluate("iconPigment.mist === '#D6DFE9'")
                expect(page.locator("#visibility-value")).to_have_text("900 m")
                page.locator("[data-hour='1']").click()
                expect(page.locator("#visibility-value")).to_have_text("400 m")
            if code == 95:
                assert page.evaluate("document.documentElement.style.getPropertyValue('--glow')") == "#F6A823"
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert len(palettes) == 22

    page.get_by_role("button", name="İkonlar", exact=True).click()
    expect(page.locator(".gallery-card")).to_have_count(11)
    page.locator("[data-preview-phase='night']").click()
    expect(page.locator("[data-preview-phase='night']")).to_have_attribute("aria-pressed", "true")
    expect(page.locator(".gallery-card").filter(has_text="Çoğunlukla açık").locator("img")).to_have_attribute(
        "src", re.compile(r"mostly-clear-night\.svg|^data:")
    )
    expect(page.get_by_text("Yalın gökyüzü")).to_have_count(0)
    page.reload()

    page.get_by_role("button", name="Widget", exact=True).click()
    expect(page.locator(".widget-current strong")).to_have_text("18°")
    expect(page.locator(".widget-condition")).to_have_text("Yağmur")
    expect(page.locator(".widget-hour")).to_have_count(3)
    expect(page.locator(".widget-hour").first).to_have_text(re.compile(r"15:00\s*19°\s*%73\s*5.4 mm"))
    widget_icon = page.locator(".widget-current img")
    widget_icon.evaluate("(img) => img.decode()")
    first = widget_icon.screenshot(animations="allow")
    page.wait_for_timeout(420)
    assert first == widget_icon.screenshot(animations="allow"), "widget icon must stay fixed"

    page.get_by_role("button", name="Tahmin", exact=True).click()
    page.locator("#open-scenarios").click()
    page.locator("[data-scenario='85']").click()
    expect(page.locator(".hero-icon")).to_have_attribute("src", re.compile(r"snow-flurry\.svg|^data:"))
    expect(page.locator("#hour-hero h1")).to_have_text("Kar sağanağı")


def main():
    verify_icons()
    with sync_playwright() as playwright, TemporaryDirectory() as isolated:
        binary = shutil.which("chromium")
        browser = playwright.chromium.launch(executable_path=binary, args=["--no-sandbox"] if binary else [])
        portable = Path(isolated) / "weather-app.html"
        shutil.copyfile(ROOT / portable.name, portable)
        source_url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/prototype/"
        for mode, width in zip((source_url, portable.as_uri()), WIDTHS, strict=True):
            context = browser.new_context(
                viewport={"width": width, "height": 800}, is_mobile=True, has_touch=True,
                device_scale_factor=2, offline=mode.startswith("file:"),
            )
            page = context.new_page()
            errors = []
            requests = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("request", lambda request: requests.append(request.url))
            opened = mode
            try:
                page.goto(opened)
            except Error as error:
                if not mode.startswith("file:") or "ERR_BLOCKED_BY_ADMINISTRATOR" not in str(error):
                    raise
                # Managed browser policy may forbid file: URLs. Supply only the isolated
                # HTML document from memory while the browser remains offline.
                opened = "http://prototype.test/portable.html"
                requests.clear()
                page.route(opened, lambda route: route.fulfill(path=portable, content_type="text/html; charset=utf-8"))
                page.goto(opened)
                print("Managed Chromium blocked file: navigation; testing isolated HTML in offline mode.")
            flows(page)
            assert not errors, errors
            if mode.startswith("file:"):
                assert set(requests) == {opened}, requests
            print(f"PASS {width}px: {opened} · 22 scenarios, hours, icons, widgets")
            context.close()
        browser.close()


if __name__ == "__main__":
    main()
