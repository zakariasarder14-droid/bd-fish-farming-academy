# Database

Generated from `app/js/schema.js` by `python tools/make_docs.py`. Do not edit by hand.

- Engine: IndexedDB, database `fish-academy`, one object store per entity, key `id`.
- Every record also has `id`, `createdAt` and `updatedAt`.
- 31 stores and 35 relationships.
- Rules checked on every save: required fields, number limits, dates, list values, that linked records exist, that a batch belongs to the chosen pond and a pond to the chosen farm, and that a female and a male fish are entered in the right place.
- A record that others point to cannot be deleted until those are removed.
- Backup is one JSON file with every store. Restore checks the whole file first and then replaces everything in one transaction.

## Relationships

| Store | Field | Points to |
|---|---|---|
| farms | userId | users |
| ponds | farmId | farms |
| batches | pondId | ponds |
| batches | supplierId | suppliers |
| diary | pondId | ponds |
| diary | batchId | batches |
| feedings | pondId | ponds |
| feedings | batchId | batches |
| feedings | itemId | inventory |
| samplings | pondId | ponds |
| samplings | batchId | batches |
| waterTests | pondId | ponds |
| harvests | pondId | ponds |
| harvests | batchId | batches |
| biofloc | pondId | ponds |
| broodstock | pondId | ponds |
| breedings | femaleId | broodstock |
| breedings | maleId | broodstock |
| eggBatches | breedingId | breedings |
| hatchBatches | eggBatchId | eggBatches |
| fryBatches | hatchBatchId | hatchBatches |
| diseases | pondId | ponds |
| diseases | batchId | batches |
| treatments | pondId | ponds |
| treatments | diseaseId | diseases |
| probiotics | pondId | ponds |
| stockMoves | itemId | inventory |
| stockMoves | supplierId | suppliers |
| expenses | farmId | farms |
| expenses | pondId | ponds |
| expenses | batchId | batches |
| sales | farmId | farms |
| sales | pondId | ponds |
| sales | batchId | batches |
| notifications | pondId | ponds |

## Stores

### users (ব্যবহারকারী)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| name | নাম | text |  | yes |  |
| phone | মোবাইল | text |  |  |  |
| district | জেলা | text |  |  |  |
| level | অভিজ্ঞতা | select |  |  | নতুন, মাঝারি, অভিজ্ঞ |
| note | মন্তব্য | textarea |  |  |  |

### farms (খামার)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| name | খামারের নাম | text |  | yes |  |
| userId | মালিক | ref to users |  |  |  |
| location | ঠিকানা | text |  |  |  |
| startDate | শুরুর তারিখ | date |  |  |  |
| note | মন্তব্য | textarea |  |  |  |

### ponds (পুকুর / ঘের / ট্যাংক)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| name | পুকুরের নাম বা নম্বর | text |  | yes |  |
| farmId | খামার | ref to farms |  | yes |  |
| kind | ধরন | select |  | yes | মজুদ পুকুর, নার্সারি পুকুর, ব্রুড পুকুর, ঘের, বায়োফ্লক ট্যাংক, আরএএস ট্যাংক, হ্যাচারি ট্যাংক |
| area | পানির আয়তন | number | শতাংশ | yes | min 0.01 |
| depth | গড় গভীরতা | number | মিটার |  | min 0; max 20 |
| season | পানি থাকে | select |  |  | সারা বছর, মৌসুমি |
| note | মন্তব্য | textarea |  |  |  |

### suppliers (সরবরাহকারী)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| name | নাম | text |  | yes |  |
| phone | মোবাইল | text |  |  |  |
| supplies | কী সরবরাহ করে | select |  |  | পোনা, খাদ্য, ওষুধ ও রাসায়নিক, যন্ত্রপাতি, অন্যান্য |
| note | মন্তব্য | textarea |  |  |  |

### batches (মাছের ব্যাচ)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| code | ব্যাচ নম্বর | text |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  | yes |  |
| speciesId | প্রজাতি | species |  | yes |  |
| stockDate | মজুদের তারিখ | date |  | yes |  |
| count | মজুদ সংখ্যা | number | টি | yes | min 1; whole number |
| weight | মজুদের গড় ওজন | number | গ্রাম | yes | min 0.0001 |
| supplierId | পোনার উৎস | ref to suppliers |  |  |  |
| status | অবস্থা | select |  | yes | চলমান, শেষ |
| note | মন্তব্য | textarea |  |  |  |

### diary (পুকুর ডায়েরি)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  | yes |  |
| batchId | মাছের ব্যাচ | ref to batches |  |  |  |
| weather | আবহাওয়া | select |  |  | রোদ, মেঘলা, বৃষ্টি, ভারী বৃষ্টি, কুয়াশা, ঝড় |
| behaviour | মাছের আচরণ | select |  |  | স্বাভাবিক, খাবার কম খাচ্ছে, পানির ওপরে খাবি খাচ্ছে, এলোমেলো সাঁতার, পাড়ে জড়ো হচ্ছে, মরা মাছ দেখা গেছে |
| mortality | মৃত মাছ | number | টি |  | min 0; whole number |
| depth | পানির গভীরতা | number | মিটার |  | min 0; max 20 |
| size | মাছের গড় দৈর্ঘ্য | number | সেমি |  | min 0; max 300 |
| exchange | পানি পরিবর্তন | number | % |  | min 0; max 100 |
| fertilizer | সার প্রয়োগ (নাম ও পরিমাণ) | text |  |  |  |
| maintenance | রক্ষণাবেক্ষণ | text |  |  |  |
| note | মন্তব্য | textarea |  |  |  |

### feedings (খাদ্য প্রয়োগ)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  | yes |  |
| batchId | মাছের ব্যাচ | ref to batches |  | yes |  |
| itemId | মজুদ থেকে খাদ্য | ref to inventory |  |  |  |
| kg | খাদ্যের পরিমাণ | number | কেজি | yes | min 0.001 |
| meals | দিনে কতবার | number | বার |  | min 0; max 24; whole number |
| appetite | খাওয়ার আগ্রহ | select |  |  | ভালো, মাঝারি, কম |
| note | মন্তব্য | textarea |  |  |  |

### samplings (নমুনা ওজন (স্যাম্পলিং))

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  | yes |  |
| batchId | মাছের ব্যাচ | ref to batches |  | yes |  |
| sampleCount | নমুনার মাছ | number | টি | yes | min 1; whole number |
| sampleWeight | নমুনার মোট ওজন | number | গ্রাম | yes | min 0.0001 |
| length | গড় দৈর্ঘ্য | number | সেমি |  | min 0 |
| liveCount | আনুমানিক জীবিত মাছ | number | টি |  | min 0; whole number |
| note | মন্তব্য | textarea |  |  |  |

### waterTests (পানি পরীক্ষা)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| time | সময় | time |  |  |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  | yes |  |
| do | দ্রবীভূত অক্সিজেন | number | mg/L |  | min 0; max 40 |
| ph | pH | number |  |  | min 0; max 14 |
| temp | তাপমাত্রা | number | °C |  | min 0; max 50 |
| tan | মোট অ্যামোনিয়া নাইট্রোজেন | number | mg/L |  | min 0; max 200 |
| no2 | নাইট্রাইট (NO₂-N হিসেবে) | number | mg/L |  | min 0; max 200 |
| no3 | নাইট্রেট (NO₃-N হিসেবে) | number | mg/L |  | min 0; max 2000 |
| alk | ক্ষারত্ব | number | mg/L CaCO₃ |  | min 0; max 2000 |
| hard | খরতা | number | mg/L CaCO₃ |  | min 0; max 20000 |
| sal | লবণাক্ততা | number | ppt |  | min 0; max 100 |
| secchi | স্বচ্ছতা (সেকি) | number | সেমি |  | min 0; max 500 |
| turb | ঘোলাত্ব | number | NTU |  | min 0 |
| tds | টিডিএস | number | mg/L |  | min 0 |
| h2s | হাইড্রোজেন সালফাইড | number | mg/L |  | min 0; max 50 |
| chl | ক্লোরোফিল-এ | number | µg/L |  | min 0 |
| note | মন্তব্য | textarea |  |  |  |

### harvests (আহরণ)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  | yes |  |
| batchId | মাছের ব্যাচ | ref to batches |  | yes |  |
| kg | মোট ওজন | number | কেজি | yes | min 0.001 |
| count | মাছের সংখ্যা | number | টি |  | min 0; whole number |
| kind | ধরন | select |  | yes | আংশিক, সম্পূর্ণ |
| note | মন্তব্য | textarea |  |  |  |

### biofloc (বায়োফ্লক ডায়েরি)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  | yes |  |
| floc | ফ্লক ভলিউম | number | mL/L |  | min 0; max 1000 |
| tss | টিএসএস | number | mg/L |  | min 0 |
| feed | খাদ্য | number | কেজি |  | min 0 |
| carbon | কার্বন উৎস | number | কেজি |  | min 0 |
| carbonSource | কার্বন উৎসের নাম | text |  |  |  |
| sludge | বের করা স্লাজ | number | লিটার |  | min 0 |
| power | বিদ্যুৎ ও বায়ু সরবরাহ | select |  |  | ঠিক ছিল, বন্ধ হয়েছিল |
| note | মন্তব্য | textarea |  |  |  |

### broodstock (ব্রুড মাছ)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| tag | ট্যাগ বা আইডি | text |  | yes |  |
| speciesId | প্রজাতি | species |  | yes |  |
| sex | লিঙ্গ | select |  | yes | পুরুষ, স্ত্রী, অজানা |
| weight | ওজন | number | কেজি | yes | min 0 |
| age | বয়স | number | বছর |  | min 0 |
| source | উৎস | text |  |  |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  |  |  |
| health | স্বাস্থ্য | select |  | yes | ভালো, পর্যবেক্ষণে, অসুস্থ, মৃত |
| feedHistory | খাদ্যের ইতিহাস | textarea |  |  |  |
| note | মন্তব্য | textarea |  |  |  |

### breedings (প্রজনন রেকর্ড)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| speciesId | প্রজাতি | species |  | yes |  |
| femaleId | স্ত্রী ব্রুড | ref to broodstock |  |  |  |
| maleId | পুরুষ ব্রুড | ref to broodstock |  |  |  |
| method | পদ্ধতি | select |  | yes | প্রাকৃতিক, প্রণোদিত (হরমোন), মুখে ডিম (তেলাপিয়া) |
| agent | হরমোনের নাম ও লট নম্বর | text |  |  |  |
| dose | প্রয়োগ করা ডোজ | text |  |  |  |
| supervisor | তত্ত্বাবধায়ক বিশেষজ্ঞ | text |  |  |  |
| temp | পানির তাপমাত্রা | number | °C |  | min 0; max 50 |
| latency | ডিম ছাড়তে সময় | number | ঘণ্টা |  | min 0 |
| note | মন্তব্য | textarea |  |  |  |

### eggBatches (ডিমের ব্যাচ)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| breedingId | প্রজনন রেকর্ড | ref to breedings |  | yes |  |
| eggs | মোট ডিম | number | টি | yes | min 1; whole number |
| fertilized | নিষিক্ত ডিম | number | টি |  | min 0; whole number |
| note | মন্তব্য | textarea |  |  |  |

### hatchBatches (হ্যাচিং ব্যাচ)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| eggBatchId | ডিমের ব্যাচ | ref to eggBatches |  | yes |  |
| unit | জার বা ট্যাংক | text |  |  |  |
| hatchlings | রেণু সংখ্যা | number | টি | yes | min 0; whole number |
| hours | ফুটতে সময় | number | ঘণ্টা |  | min 0 |
| cost | উৎপাদন খরচ | number | টাকা |  | min 0 |
| note | মন্তব্য | textarea |  |  |  |

### fryBatches (পোনার ব্যাচ)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| hatchBatchId | হ্যাচিং ব্যাচ | ref to hatchBatches |  | yes |  |
| fry | ধানী পোনা | number | টি |  | min 0; whole number |
| fingerlings | আঙুলে পোনা | number | টি |  | min 0; whole number |
| transportDead | পরিবহনে মৃত | number | টি |  | min 0; whole number |
| cost | নার্সিং খরচ | number | টাকা |  | min 0 |
| note | মন্তব্য | textarea |  |  |  |

### ingredients (খাদ্য উপাদান)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| name | উপাদানের নাম | text |  | yes |  |
| dm | শুষ্ক পদার্থ | number | % | yes | min 0; max 100 |
| cp | আমিষ (শুষ্ক ভিত্তিতে) | number | % | yes | min 0; max 100 |
| fat | চর্বি (শুষ্ক ভিত্তিতে) | number | % |  | min 0; max 100 |
| fibre | আঁশ (শুষ্ক ভিত্তিতে) | number | % |  | min 0; max 100 |
| ge | মোট শক্তি | number | MJ/kg DM |  | min 0; max 45 |
| price | দাম | number | টাকা/কেজি |  | min 0 |
| source | তথ্যের উৎস | text |  | yes |  |

### formulas (খাদ্য ফর্মুলা)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| name | ফর্মুলার নাম | text |  | yes |  |
| speciesId | প্রজাতি | species |  |  |  |
| batchKg | ব্যাচের ওজন | number | কেজি |  | min 0 |
| mix | উপাদান ও শতকরা হার | textarea |  | yes |  |
| protein | হিসাব করা আমিষ | number | % |  | min 0; max 100 |
| costKg | প্রতি কেজি খরচ | number | টাকা |  | min 0 |
| status | যাচাই | select |  | yes | শিক্ষামূলক অনুমান, পুষ্টিবিদ যাচাই করেছেন |
| note | মন্তব্য | textarea |  |  |  |

### cultures (প্লাংকটন কালচার)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | শুরুর তারিখ | date |  | yes |  |
| organism | জীব | select |  | yes | Chlorella, Scenedesmus, Moina, Daphnia, Rotifer, Copepod, Infusoria, Artemia, অন্যান্য |
| vessel | পাত্র | text |  |  |  |
| volume | আয়তন | number | লিটার |  | min 0 |
| density | শুরুর ঘনত্ব | number | টি/লিটার |  | min 0 |
| medium | খাদ্য বা মাধ্যম | text |  |  |  |
| harvest | মোট আহরণ | number | গ্রাম |  | min 0 |
| status | অবস্থা | select |  |  | চলমান, আহরিত, ভেঙে পড়েছে, দূষিত |
| note | মন্তব্য | textarea |  |  |  |

### diseases (রোগের রেকর্ড)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  | yes |  |
| batchId | মাছের ব্যাচ | ref to batches |  |  |  |
| signs | লক্ষণ | textarea |  | yes |  |
| suspected | সন্দেহ করা রোগ | text |  |  |  |
| affected | আক্রান্ত মাছ | number | টি |  | min 0; whole number |
| dead | মৃত মাছ | number | টি |  | min 0; whole number |
| confirmed | নিশ্চিত হয়েছে? | select |  | yes | না, প্রাথমিক সন্দেহ, হ্যাঁ, ল্যাব পরীক্ষায়, হ্যাঁ, বিশেষজ্ঞ দেখেছেন |
| expert | বিশেষজ্ঞের নাম | text |  |  |  |
| photo | ছবি (শুধু এই ফোনে থাকে) | photo |  |  |  |
| note | মন্তব্য | textarea |  |  |  |

### treatments (চিকিৎসা ও প্রয়োগ)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  | yes |  |
| diseaseId | রোগের রেকর্ড | ref to diseases |  |  |  |
| product | পণ্যের নাম | text |  | yes |  |
| active | সক্রিয় উপাদান | text |  |  |  |
| amount | প্রয়োগ করা পরিমাণ | text |  | yes |  |
| prescriber | কে পরামর্শ দিয়েছেন | text |  | yes |  |
| withdrawal | আহরণ নিষেধ (withdrawal) | number | দিন |  | min 0; whole number |
| note | মন্তব্য | textarea |  |  |  |

### chemicals (রাসায়নিক ও ওষুধ লাইব্রেরি)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| generic | জেনেরিক নাম | text |  | yes |  |
| brand | বাণিজ্যিক নাম | text |  |  |  |
| active | সক্রিয় উপাদান | text |  |  |  |
| maker | প্রস্তুতকারক | text |  |  |  |
| species | অনুমোদিত প্রজাতি | text |  |  |  |
| purpose | অনুমোদিত কাজ | text |  |  |  |
| concentration | অনুমোদিত মাত্রা (লেবেল থেকে) | text |  |  |  |
| label | লেবেলের নির্দেশ | textarea |  |  |  |
| method | প্রয়োগ পদ্ধতি | text |  |  |  |
| safety | সতর্কতা | textarea |  |  |  |
| withdrawal | withdrawal period | number | দিন |  | min 0; whole number |
| envRisk | পরিবেশ ঝুঁকি | text |  |  |  |
| source | অনুমোদনের উৎস | text |  |  |  |
| checked | শেষ যাচাইয়ের তারিখ | date |  |  |  |
| status | অনুমোদনের অবস্থা | select |  | yes | যাচাই করা হয়নি, অনুমোদিত (উৎস আছে), সীমিত ব্যবহার, নিষিদ্ধ |

### probiotics (প্রোবায়োটিক প্রয়োগ)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  | yes |  |
| product | পণ্যের নাম | text |  | yes |  |
| strain | ব্যাকটেরিয়া / স্ট্রেইন | text |  |  |  |
| lot | লট নম্বর | text |  |  |  |
| expiry | মেয়াদ শেষ | date |  |  |  |
| amount | পরিমাণ (লেবেল অনুযায়ী) | text |  | yes |  |
| before | প্রয়োগের আগে পানির অবস্থা | text |  |  |  |
| after | প্রয়োগের পরে পানির অবস্থা | text |  |  |  |
| note | মন্তব্য | textarea |  |  |  |

### inventory (মজুদ পণ্য)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| name | পণ্যের নাম | text |  | yes |  |
| category | শ্রেণি | select |  | yes | খাদ্য, সার, চুন, প্রোবায়োটিক, ওষুধ, টেস্ট কিট, যন্ত্রপাতি, খুচরা যন্ত্রাংশ |
| unit | একক | select |  | yes | কেজি, গ্রাম, লিটার, মিলি, টি, প্যাকেট |
| minStock | এর নিচে নামলে সতর্ক করুন | number |  |  | min 0 |
| note | মন্তব্য | textarea |  |  |  |

### stockMoves (ক্রয় ও ব্যবহার)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| itemId | পণ্য | ref to inventory |  | yes |  |
| kind | ধরন | select |  | yes | ক্রয়, ব্যবহার, নষ্ট |
| qty | পরিমাণ | number |  | yes | min 0.0001 |
| price | মোট দাম | number | টাকা |  | min 0 |
| supplierId | সরবরাহকারী | ref to suppliers |  |  |  |
| expiry | মেয়াদ শেষ | date |  |  |  |
| note | মন্তব্য | textarea |  |  |  |

### expenses (খরচ)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| farmId | খামার | ref to farms |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  |  |  |
| batchId | মাছের ব্যাচ | ref to batches |  |  |  |
| category | খাত | select |  | yes | পুকুর প্রস্তুতি, পুকুর ভাড়া, পুকুর খনন, পোনা, খাদ্য, শ্রমিক, বিদ্যুৎ, জ্বালানি, পানি, চুন, সার, ওষুধ, প্রোবায়োটিক, যন্ত্রপাতি, পরিবহন, আহরণ, বাজারজাত, অন্যান্য |
| amount | টাকা | number | টাকা | yes | min 0 |
| note | মন্তব্য | textarea |  |  |  |

### sales (বিক্রি)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| farmId | খামার | ref to farms |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  |  |  |
| batchId | মাছের ব্যাচ | ref to batches |  |  |  |
| kg | পরিমাণ | number | কেজি | yes | min 0 |
| price | দর | number | টাকা/কেজি | yes | min 0 |
| buyer | ক্রেতা | text |  |  |  |
| note | মন্তব্য | textarea |  |  |  |

### notifications (মনে করিয়ে দিন)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | কবে | date |  | yes |  |
| title | কী কাজ | text |  | yes |  |
| pondId | পুকুর / ঘের / ট্যাংক | ref to ponds |  |  |  |
| done | অবস্থা | select |  | yes | বাকি, শেষ |
| note | মন্তব্য | textarea |  |  |  |

### calcs (সংরক্ষিত হিসাব)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| calc | ক্যালকুলেটর | text |  |  |  |
| title | শিরোনাম | text |  |  |  |
| summary | ফলাফল | textarea |  |  |  |

### progress (পাঠের অগ্রগতি)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| lessonId | পাঠ | text |  | yes |  |
| score | স্কোর | number |  |  | min 0 |
| total | মোট | number |  |  | min 0 |
| date | তারিখ | date |  | yes |  |

### reviews (বিষয়বস্তু পর্যালোচনা)

| Field | Label | Type | Unit | Required | Rules |
|---|---|---|---|---|---|
| date | তারিখ | date |  | yes |  |
| contentId | বিষয় | text |  | yes |  |
| reviewer | পর্যালোচকের নাম | text |  | yes |  |
| position | পদবি ও প্রতিষ্ঠান | text |  | yes |  |
| verdict | মতামত | select |  | yes | সঠিক, সংশোধন দরকার, ব্যবহার অনুপযুক্ত |
| note | মন্তব্য | textarea |  |  |  |
