# Bangladesh Fish Farming Academy & Smart Farm Management System

Specification, version 1.1, 30 December 2026.

## 1. What the product is

An offline-first Progressive Web App in Bengali that teaches fish farming from zero and keeps a farm's records. It serves two people: a farmer who has never studied aquaculture, and a commercial farm or hatchery that needs traceable records.

Three rules outrank every feature:

1. A number about biology, medicine or chemistry appears only with a source. Without one, the screen says the information is not verified.
2. High-risk topics (hormones, medicine, chemicals, feed formulas) carry a visible verification status.
3. Values never move between species. Shrimp values are never derived from fish values.

## 2. Architecture

| Layer | Choice | Reason |
|---|---|---|
| Interface | Plain HTML, CSS and JavaScript modules | No build step or package manager. Any developer can maintain it, and it stays small on slow phones. |
| Routing | Hash routes (`#/lesson/p01`) | Works offline and on any static host |
| Structured data | IndexedDB, one object store per entity | Required for large, durable records. LocalStorage is not used. |
| Knowledge | JavaScript data modules in `app/data/` | Shipped with the app, so lessons work offline |
| Calculations | Pure functions in `app/js/calc.js` | No screen code inside, so they can be tested alone |
| Offline | Service worker with a versioned precache | The whole app is stored on first visit |
| Assistant | Local search over the reviewed library | It can only answer from stored content, so it cannot invent facts |

Data flow: a screen reads `data/` and IndexedDB, calls `calc.js`, and writes through `db.js`. `db.js` validates each record against `schema.js` before saving.

## 3. Folder structure

```
app/
  index.html  manifest.webmanifest  sw.js
  css/app.css   icons/
  js/   main.js routes.js        start-up, navigation, list of screens
        views-learn.js           lessons, species, water, health, emergency, search, assistant
        views-farm.js            calculators, ponds, record forms, business, reports, settings
        schema.js db.js farm.js  stored records, saving and checking, farm figures
        calc.js reports.js       calculators and reports, without screen code
        library.js assistant.js  search index and offline assistant
        ui.js chart.js figures.js
  data/ refs species feed protocols water emergency disease livefood safety lessons-1 to 3
  tests/  index.html tests.js, and docs.html for the generated documents
docs/     specification, database, references, content status, manual, test report
tools/    set_version.py make_docs.py make_icons.py
serve.py  local web server
```

## 4. Navigation and the 25 modules

| Navigation section | Modules |
|---|---|
| হোম (Home) | 24 dashboard |
| শিখুন (Learn) | 01 Academy, 15 Organic |
| মাছের প্রজাতি (Species) | 02 |
| হ্যাচারি (Hatchery) | 03 Hatchery, 04 Breeding, 05 Egg and fry, 06 Broodstock |
| ক্যালকুলেটর (Calculators) | Section 5 engine |
| পুকুর ডায়েরি (Pond diary) | 07, 21 Growth |
| খাদ্য ও পুষ্টি (Feed) | 10, 11, 12 Live food |
| পানির মান (Water) | 08, 13 Probiotics, 14 Algae |
| মাছের স্বাস্থ্য (Health) | 16, 17 Safety library |
| চিংড়ি চাষ (Shrimp) | 18 |
| আধুনিক চাষ (Modern) | 19 Biofloc, 20 RAS |
| খামার ব্যবসা (Business) | 22, 23 |
| রিপোর্ট (Reports) | 24 |
| সহকারী (Assistant) | 25 |
| সেটিংস (Settings) | Backup, content review, references |
| জরুরি সাহায্য (Emergency) | 09, one tap from every screen |

## 5. Calculator formulas

| Calculator | Formula |
|---|---|
| Area | length × width; 1 decimal = 40.4686 m²; 1 acre = 100 decimal; 1 hectare = 247.105 decimal |
| Volume | area × mean depth |
| Biomass | number × survival × mean weight |
| Daily feed | biomass × rate % |
| Weekly and monthly feed | daily feed summed, with growth = feed ÷ FCR added each day |
| FCR | feed given ÷ weight gained |
| SGR | (ln W₂ − ln W₁) ÷ days × 100 |
| Survival, mortality | live ÷ stocked × 100; dead ÷ stocked × 100 |
| Fertilisation, hatching | fertilised ÷ eggs × 100; hatchlings ÷ fertilised × 100 |
| Hormone reference | body weight × published dose; volume = mg ÷ concentration |
| Un-ionised ammonia | TAN ÷ (10^(pKa − pH) + 1), pKa = 0.09018 + 2729.92 ÷ (273.2 + T) |
| Biofloc carbon | (target C:N − feed C:N) × feed N ÷ carbon fraction of source |
| Water exchange | C₁ = C₀(1 − f) + C_in × f |
| Protein square | Pearson square between two ingredients |
| Profit | revenue − cost; margin, ROI and break-even price follow |

## 6. Scientific research plan

Source order: Department of Fisheries, BFRI, BAU, WorldFish, FAO, WOAH, peer-reviewed journals, then recognised extension services.

Every reference stores title, author, publisher, year, URL, section used, check date, evidence grade and how it was read (full text, part, or search summary). Grades:

- **A**: official or intergovernmental publication, read directly.
- **B**: peer-reviewed research, read directly.
- **C**: practical guidance, or a source seen only in summary. Needs local verification.

A person qualified in fisheries must still review the content. The app records that review per topic, and every topic starts as "not reviewed by an expert".

## 7. Fifty-species plan

Group 1 has a researched FAO or journal profile: major and Chinese carps, common carp, tilapia, golda, bagda, vannamei, bhetki, milkfish, mullet, shing. Group 2 has partial Bangladesh guidance from WorldFish: mola, Thai sarpunti, magur, koi. Group 3 is listed with names and category only, and each missing field is shown as unverified. Banned species are listed so farmers can recognise and avoid them.

## 8. Design system

| Token | Value | Use |
|---|---|---|
| Deep water | `#0B4A45` | Header, headings |
| Teal | `#0F766E` | Actions, links |
| Shallow water | `#DCEFF4` | Quiet panels |
| Leaf | `#3F7D3A` | Good status |
| Alert | `#C2410C` | Emergency only |
| White | `#FFFFFF` | Page |

Type: Noto Sans Bengali, Nirmala UI or the phone's own Bengali font. Base size 18 px. Touch targets are at least 44 px. The home screen opens with a pond cross-section, because the layers of a pond are the idea behind carp polyculture.

## 9. Risks

| Risk | Handling |
|---|---|
| Wrong hormone or medicine dose harms fish, people or exports | Only read-in-full protocols reach the calculator. No medicine doses are given. |
| Rules change | Each regulatory item stores its last check date |
| Browser data is lost if the user clears it | Persistent storage is requested, and the app reminds the user to back up |
| Sources disagree | Both values are shown with a conflict note |
| Farmer trusts the app over a vet | Every disease page says the result is a preliminary screen |
| Phones need HTTPS to install a PWA | Explained in the manual; hosting needs the owner's permission |
