#!/usr/bin/env bash
# Builds two files with the plain Android SDK tools: no Gradle, no libraries.
#   build/fish-academy-unsigned.apk  the app, still to be signed with the owner's key (tools/sign_apk.py)
#   build/test.apk                   the same app with the test page and debugging, for android/check.py only
# Needs ANDROID_HOME (build-tools and one platform) and a JDK. Runs on GitHub in .github/workflows/android.yml.
set -euo pipefail
cd "$(dirname "$0")/.."
tools=$(ls -d "$ANDROID_HOME"/build-tools/*/ | grep -v rc | sort -V | tail -1)
jar=$(ls -d "$ANDROID_HOME"/platforms/android-*/android.jar | sort -V | tail -1)
echo "tools: $tools  platform: $jar"
out=build
rm -rf "$out"
mkdir -p "$out/res/drawable-nodpi" "$out/classes" "$out/dex"
cp -r app "$out/assets-test"
cp -r app "$out/assets"
rm -rf "$out/assets/tests" "$out/assets/sw.js"   # the installed app needs neither
cp app/icons/icon-512.png "$out/res/drawable-nodpi/icon.png"
"$tools/aapt2" compile --dir "$out/res" -o "$out/res.zip"
javac --release 11 -encoding UTF-8 -cp "$jar" -d "$out/classes" android/MainActivity.java
"$tools/d8" --release --lib "$jar" --min-api 26 --output "$out/dex" $(find "$out/classes" -name '*.class')

pack() { # assets folder, output file, extra aapt2 options
  "$tools/aapt2" link -I "$jar" --manifest android/AndroidManifest.xml -A "$1" \
    --min-sdk-version 26 --target-sdk-version 34 ${3:-} -o "$out/base.apk" "$out/res.zip"
  (cd "$out/dex" && zip -q -X ../base.apk classes.dex)
  "$tools/zipalign" -f -p 4 "$out/base.apk" "$2"
}
pack "$out/assets" "$out/fish-academy-unsigned.apk"
pack "$out/assets-test" "$out/test.apk" --debug-mode
keytool -genkeypair -keystore "$out/test.jks" -storepass testing -alias t -keyalg RSA -keysize 2048 -validity 30 -dname CN=test
"$tools/apksigner" sign --ks "$out/test.jks" --ks-pass pass:testing "$out/test.apk"
"$tools/aapt2" dump badging "$out/fish-academy-unsigned.apk" | head -12
ls -l "$out"/*.apk
