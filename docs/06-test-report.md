# Test report

Version 1.2, tested on 30 December 2026 on Windows 11. Version 1.2 adds the Windows and Android app files. The learning content is the same as in 1.1.

## Automatic tests

138 tests, 138 passed, in both the Claude desktop browser and Microsoft Edge 159. To repeat them, start the app and open `http://localhost:8080/tests/`. The data half also passed on the Windows start file's own server, and the screens half from a sub-folder address like the one GitHub Pages uses. They use a separate test database and never touch farm records.

| Area | What is checked |
|---|---|
| Calculators | All 37. Results compared with hand calculations or figures printed in SRAC and WorldFish publications. |
| Units and digits | Conversions, Bengali and English number entry |
| Database | Save, read, delete, required fields, limits, links between records, delete guard |
| Backup | Full export and restore, damaged files refused |
| Farm figures | Biomass, FCR, survival, SGR, finance, stock |
| Content | 50 species, 16 emergencies, 15 water parameters, named diseases, every reference ID exists |
| Search and assistant | Sample questions, no medicine dose given, no answer to unrelated questions |
| Screens | 514 screens opened by following every internal link, with no dead link and no broken text |
| Forms | Every record form opens, saves and keeps each value. Every calculator runs through its own screen. |
| Reports | All 14 build, columns match, totals agree between reports, date filter works |
| Offline package | Every loaded file is in the offline list, and the version matches the files |

## App files

| File | What was checked |
|---|---|
| `FishAcademy.exe` | Both test halves passed in Edge on a build that also holds the test page. The released file opened its own window, a second start did not open a second server, and only files packed inside it are served. |
| `fish-academy.apk` | Built and signed. Google's `apksigner` accepts the signature and `zipalign` the alignment. The web files were taken out of the finished APK and run at phone size in a desktop browser with a stand-in for the phone's save and print functions: every linked screen opened without an error, saving a backup and cancelling it gave the right message. |

**The APK has not been started on a phone or an emulator.** Its Android part (saving files, printing, choosing a photo, the back button, keeping records after closing) is therefore untested. `android/check.py` tests these on an emulator when GitHub runs `.github/workflows/android.yml`.

## Checked by hand in the browser

| Check | Result |
|---|---|
| A 60-day season entered through the forms with Bengali digits | Figures matched hand calculation: 170 kg biomass, FCR 0.89, SGR 3.84 % per day |
| Wrong entries (empty name, negative deaths) | Refused, with a message beside the field |
| Alerts for low oxygen, ammonia, high pH, low stock, expiry | Shown on the home screen |
| CSV from reports | Row counts match the screen, and Excel can read the Bengali text (UTF-8 mark present) |
| Backup and restore from Settings | Restored data identical to the backup |
| Offline, with the server stopped and the page reloaded | Lessons, search, assistant, calculators, reports and saving all worked |
| Update to a new version | Old copy replaced after reloading |
| Phone size 375 × 812 | No sideways scrolling on 34 screens. Buttons at least 40 px high. |
| Desktop size 1280 × 860 | Side menu and wide tables display correctly |
| Print to PDF in Edge | Lesson and 18-column report print correctly in Bengali |
| Form labels, menu by keyboard, focus after navigation | Correct on the screens checked |

The rows above were checked on version 1.0. On version 1.1 the phone view, one lesson, one calculator and one species page were looked at again.

## Fixed in version 1.1

A full review of the code and of every cited fact found these problems.

- Asking the assistant about feeding bagda shrimp stopped with an error.
- Water alerts could open the wrong page. Cold water opened the page for hot water.
- Tilapia water at 25 to 30 °C raised a red alert, although only the preferred range had been left.
- Expiry alerts looked at stock that had already been used.
- Feed kept in packets was not taken off the stock, without any notice. Such a link is now refused with a message.
- Feeding, sampling and harvest could be dated before the fish were stocked.
- Nitrite had no stated unit. Records now say NO₂-N, and the salt calculator converts.
- Weekly and monthly feed kept one rate while the fish grew into another weight class.
- A damaged backup file could show a technical error.
- Dozens of facts were corrected, reworded or given the right source, in species, diseases, live food, feed storage and breeding.

Added: natural-habitat facts for 19 species, the gulsha protocol, lessons on organic certification, natural-feed farming and how probiotics work, an information box on every lesson, days of feed left, water depth and fish length in the diary, and a Windows start file that needs no Python.

## Errors found and fixed during testing of version 1.0

- Sample weighings could not be saved, because a field named "length" clashed with a built-in form property. The calculators had the same weakness.
- Questions about pangas were not recognised.
- Home screen alerts sat below the pond picture. They now come first.
- Figure and chart labels were too small on phones.
- The settings page could say "offline ready" when the offline copy was missing.

## Not tested

- A real Android phone or an Android emulator. Phone checks used a phone-sized window on a computer.
- Installing from the browser. That needs a phone with an HTTPS address, or a click on the desktop install button.
- Firefox and Safari.
- Screen readers.
- Very large farms, with many thousands of records.
- Use by real farmers.
- The scientific content, which no fisheries expert has reviewed. See `04-content-status.md`.
