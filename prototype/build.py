"""Generate the portable HTML from local source and vendored Meteocons."""
from base64 import b64encode
from pathlib import Path
import json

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
for filename in ("data.js", "app.js"):
    html = html.replace(f'  <script src="{filename}" defer></script>\n', "")
    scripts.append((root / filename).read_text(encoding="utf-8"))
html = html.replace("</body>", "\n".join(f"<script>\n{script}\n</script>" for script in scripts) + "\n</body>")
(root / "weather-app.html").write_text(html, encoding="utf-8")
