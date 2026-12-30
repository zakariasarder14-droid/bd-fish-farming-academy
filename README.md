# Bangladesh Fish Farming Academy

An offline Bengali web app for learning fish farming and keeping farm records. Plain HTML, CSS and JavaScript, with no build step and no packages to install.

## Get the app

- Android phone (8 or newer): [fish-academy.apk](https://github.com/zakariasarder14-droid/bd-fish-farming-academy/releases/latest/download/fish-academy.apk)
- Windows laptop: [FishAcademy.exe](https://github.com/zakariasarder14-droid/bd-fish-farming-academy/releases/latest/download/FishAcademy.exe), one file, nothing to install
- Any phone or laptop, without a file: open <https://zakariasarder14-droid.github.io/bd-fish-farming-academy/app/> once with internet, then install it from the browser menu. It works offline afterwards.
- Source copy for Windows: [download the zip](https://github.com/zakariasarder14-droid/bd-fish-farming-academy/archive/refs/heads/main.zip), extract it and double-click `start-windows.bat`.

The two files do not come from an app store and carry no paid publisher certificate, so Windows and Android show a warning before the first start.

No fisheries expert has reviewed the content. Farm records stay on each device; nothing is sent anywhere. The APK, the web link and the Windows copy each keep their own records. Use a backup file to move them.

## Run

Windows: double-click `start-windows.bat`. It needs nothing installed.

Any system with Python 3:

```
python serve.py
```

Open `http://localhost:8080`. Tests are at `http://localhost:8080/tests/`.

## Documents

- `docs/01-specification.md`: architecture, formulas, research plan, design
- `docs/02-database.md`: every store and field
- `docs/03-references.md`: all sources
- `docs/04-content-status.md`: **what is missing or unverified. Read this before giving the app to farmers.**
- `docs/05-user-manual-bn.md`: Bengali user manual, with installation
- `docs/06-test-report.md`: what was tested and what was not

## Building the app files

- Windows: `python tools/build_windows.py` makes `dist/FishAcademy.exe` with the C# compiler that is part of Windows.
- Android: `python tools/build_android.py <build-tools folder> <android.jar> <JDK folder>` builds, signs and checks `dist/fish-academy.apk`. It needs Android build-tools 34, Android platform 34 and a JDK 17, all unpacked from their zip files.
- `.github/workflows/android.yml` builds the same app without the owner's key and tests it on an emulator. The result goes to the branch `apk-build`. Raise `versionCode` in `android/AndroidManifest.xml` for every new release.
- The signing key is `private/fish-academy-key.pfx` on the owner's computer. **Never upload it, and keep a copy.** Without it, phones refuse updates and the app must be removed first, which deletes its records.

## After changing the app

1. `python tools/set_version.py`, otherwise installed copies do not update.
2. Open the tests page. `?part=data` and `?part=screens` run the two halves separately.
3. `python tools/make_docs.py` with the app running, if data or the schema changed.

Content rule: a number about biology, medicine or chemistry needs a source in `app/data/refs.js`. Without one, leave the field out and the app shows it as not verified.
