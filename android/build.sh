#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

: "${ANDROID_SDK_ROOT:?Set ANDROID_SDK_ROOT to an Android SDK with platform 35 and build-tools 35.0.0}"
: "${WEATHER_KEYSTORE:?Set WEATHER_KEYSTORE to the signing keystore}"
: "${WEATHER_STORE_PASSWORD:?Set WEATHER_STORE_PASSWORD for the signing keystore}"
: "${WEATHER_KEY_ALIAS:=weather-app}"
: "${WEATHER_KEY_PASSWORD:=$WEATHER_STORE_PASSWORD}"
export WEATHER_STORE_PASSWORD WEATHER_KEY_PASSWORD
platform="${WEATHER_ANDROID_JAR:-$ANDROID_SDK_ROOT/platforms/android-35/android.jar}"
tools="${WEATHER_BUILD_TOOLS:-$ANDROID_SDK_ROOT/build-tools/35.0.0}"
output="${WEATHER_BUILD_DIR:-$PWD/android/build}"
mkdir -p "$output"/{assets,classes,dex,generated}
python3 prototype/build.py --live-output "$output/assets/index.html"
node - "$output/assets/widget-weather.json" <<'JS'
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('prototype/data.js', 'utf8');
const mapping = vm.runInNewContext(source + `
  JSON.stringify(Object.fromEntries(Object.entries(weather).map(([raw, [code]]) => [
    raw, { title: conditions[code].title, icon: conditions[code].icon },
  ])))`);
fs.writeFileSync(process.argv[2], mapping);
JS

version_args=()
if [[ -n "${WEATHER_VERSION_CODE:-}" || -n "${WEATHER_VERSION_NAME:-}" ]]; then
  : "${WEATHER_VERSION_CODE:?Set WEATHER_VERSION_CODE together with WEATHER_VERSION_NAME}"
  : "${WEATHER_VERSION_NAME:?Set WEATHER_VERSION_NAME together with WEATHER_VERSION_CODE}"
  version_args=(--replace-version --version-code "$WEATHER_VERSION_CODE" --version-name "$WEATHER_VERSION_NAME")
fi
"$tools/aapt2" compile --dir android/res -o "$output/resources.zip"
"$tools/aapt2" link -o "$output/resources.apk" -I "$platform" --manifest android/AndroidManifest.xml \
  --java "$output/generated" -A "$output/assets" "${version_args[@]}" "$output/resources.zip"
mapfile -t sources < <(find android/src "$output/generated" -name '*.java' -type f)
if [ -n "${WEATHER_ECJ_JAR:-}" ]; then
  java -jar "$WEATHER_ECJ_JAR" -1.8 -proc:none -bootclasspath "$platform" -d "$output/classes" "${sources[@]}"
else
  javac --release 8 -classpath "$platform" -d "$output/classes" "${sources[@]}"
fi
mapfile -t classes < <(find "$output/classes" -name '*.class' -type f)
"$tools/d8" --lib "$platform" --min-api 26 --output "$output/dex" "${classes[@]}"
cp "$output/resources.apk" "$output/unsigned.apk"
zip -jq "$output/unsigned.apk" "$output/dex/classes.dex"
"$tools/zipalign" -f 4 "$output/unsigned.apk" "$output/aligned.apk"
"$tools/apksigner" sign --ks "$WEATHER_KEYSTORE" --ks-key-alias "$WEATHER_KEY_ALIAS" \
  --ks-pass env:WEATHER_STORE_PASSWORD --key-pass env:WEATHER_KEY_PASSWORD \
  --v4-signing-enabled false --out "$output/Weather-APP.apk" "$output/aligned.apk"
"$tools/apksigner" verify --verbose "$output/Weather-APP.apk"
