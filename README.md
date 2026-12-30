# Bangladesh Fish Farming Academy

An offline Bengali web app for learning fish farming and keeping farm records. Plain HTML, CSS and JavaScript, with no build step and no packages to install.

## Get the app

- Phone or laptop: open <https://zakariasarder14-droid.github.io/bd-fish-farming-academy/app/> once with internet, then install it from the browser menu. It works offline afterwards.
- Laptop copy (Windows): [download the zip](https://github.com/zakariasarder14-droid/bd-fish-farming-academy/archive/refs/heads/main.zip), extract it and double-click `start-windows.bat`.

No fisheries expert has reviewed the content. Farm records stay in the browser of each device; nothing is sent anywhere.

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

## After changing the app

1. `python tools/set_version.py`, otherwise installed copies do not update.
2. Open the tests page. `?part=data` and `?part=screens` run the two halves separately.
3. `python tools/make_docs.py` with the app running, if data or the schema changed.

Content rule: a number about biology, medicine or chemistry needs a source in `app/data/refs.js`. Without one, leave the field out and the app shows it as not verified.
