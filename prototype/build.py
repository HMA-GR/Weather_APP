"""Generate the portable HTML from local source and vendored Meteocons."""
from argparse import ArgumentParser
from base64 import b64encode
from pathlib import Path
import json

parser = ArgumentParser(description=__doc__)
parser.add_argument("--live-output", type=Path, help="Write a live build to this path instead of the demo")
args = parser.parse_args()
root = Path(__file__).resolve().parent
html = (root / "index.html").read_text(encoding="utf-8")
css = (root / "styles.css").read_text(encoding="utf-8")
license_text = (root / "icons/LICENSE").read_text(encoding="utf-8")
icons = {
    path.relative_to(root).as_posix(): "data:image/svg+xml;base64,"
    + b64encode(path.read_bytes()).decode("ascii")
    for path in sorted((root / "icons").glob("*/*.svg"))
}
html = html.replace(
    '<link rel="stylesheet" href="styles.css">',
    f"<!--\nMeteocons Filled\n{license_text}-->\n  <style>\n{css}</style>",
)
scripts = [f"const embeddedIcons = {json.dumps(icons, separators=(',', ':'))};"]
filenames = ["data.js"]
if args.live_output:
    html = html.replace("<head>", """<head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com; base-uri 'none'; form-action 'none'">""")
    filenames.extend(("vendor/astronomy.browser.min.js", "live.js"))
filenames.append("app.js")
for filename in filenames:
    html = html.replace(f'  <script src="{filename}" defer></script>\n', "")
    scripts.append((root / filename).read_text(encoding="utf-8"))
html = html.replace("</body>", "\n".join(f"<script>\n{script}\n</script>" for script in scripts) + "\n</body>")
output = args.live_output or root / "weather-app.html"
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(html, encoding="utf-8")
