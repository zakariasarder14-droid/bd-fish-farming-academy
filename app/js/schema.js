// Every stored entity, its fields, relationships and validation rules.
// The forms, lists, CSV export, backup checks and docs/02-database.md all follow this file.

const t = (key, label, o = {}) => ({ key, label, type: 'text', ...o });
const n = (key, label, unit = '', o = {}) => ({ key, label, unit, type: 'number', min: 0, ...o });
const d = (key, label = 'তারিখ', o = {}) => ({ key, label, type: 'date', required: true, ...o });
const s = (key, label, options, o = {}) => ({ key, label, type: 'select', options, ...o });
const r = (key, label, ref, o = {}) => ({ key, label, type: 'ref', ref, ...o });
const a = (key = 'note', label = 'মন্তব্য', o = {}) => ({ key, label, type: 'textarea', ...o });
const REQ = { required: true };
/** Bengali digits for messages. calc.js has the full number formatter; this file stays free of imports. */
export const digits = v => String(v).replace(/\d/g, c => '০১২৩৪৫৬৭৮৯'[c]);

const pond = (o = REQ) => r('pondId', 'পুকুর / ঘের / ট্যাংক', 'ponds', o);
const batch = (o = {}) => r('batchId', 'মাছের ব্যাচ', 'batches', o);
const species = (o = REQ) => ({ key: 'speciesId', label: 'প্রজাতি', type: 'species', ...o });
const pct = (key, label, o = {}) => n(key, label, '%', { max: 100, ...o });

export const SCHEMA = {
  users: { label: 'ব্যবহারকারী', group: 'farm', fields: [t('name', 'নাম', REQ), t('phone', 'মোবাইল'), t('district', 'জেলা'), s('level', 'অভিজ্ঞতা', ['নতুন', 'মাঝারি', 'অভিজ্ঞ']), a()] },
  farms: { label: 'খামার', group: 'farm', fields: [t('name', 'খামারের নাম', REQ), r('userId', 'মালিক', 'users'), t('location', 'ঠিকানা'), d('startDate', 'শুরুর তারিখ', { required: false }), a()] },
  ponds: { label: 'পুকুর / ঘের / ট্যাংক', group: 'farm', fields: [t('name', 'পুকুরের নাম বা নম্বর', REQ), r('farmId', 'খামার', 'farms', REQ), s('kind', 'ধরন', ['মজুদ পুকুর', 'নার্সারি পুকুর', 'ব্রুড পুকুর', 'ঘের', 'বায়োফ্লক ট্যাংক', 'আরএএস ট্যাংক', 'হ্যাচারি ট্যাংক'], REQ), n('area', 'পানির আয়তন', 'শতাংশ', { required: true, min: 0.01 }), n('depth', 'গড় গভীরতা', 'মিটার', { max: 20 }), s('season', 'পানি থাকে', ['সারা বছর', 'মৌসুমি']), a()] },
  suppliers: { label: 'সরবরাহকারী', group: 'business', fields: [t('name', 'নাম', REQ), t('phone', 'মোবাইল'), s('supplies', 'কী সরবরাহ করে', ['পোনা', 'খাদ্য', 'ওষুধ ও রাসায়নিক', 'যন্ত্রপাতি', 'অন্যান্য']), a()] },

  batches: { label: 'মাছের ব্যাচ', group: 'pond', title: (x, L) => `${L.species(x.speciesId)} ${x.code}`, fields: [t('code', 'ব্যাচ নম্বর', REQ), pond(), species(), d('stockDate', 'মজুদের তারিখ'), n('count', 'মজুদ সংখ্যা', 'টি', { required: true, min: 1, integer: true }), n('weight', 'মজুদের গড় ওজন', 'গ্রাম', { required: true, min: 0.0001 }), r('supplierId', 'পোনার উৎস', 'suppliers'), s('status', 'অবস্থা', ['চলমান', 'শেষ'], { required: true, default: 'চলমান' }), a()] },
  diary: { label: 'পুকুর ডায়েরি', group: 'pond', fields: [d('date'), pond(), batch(), s('weather', 'আবহাওয়া', ['রোদ', 'মেঘলা', 'বৃষ্টি', 'ভারী বৃষ্টি', 'কুয়াশা', 'ঝড়']), s('behaviour', 'মাছের আচরণ', ['স্বাভাবিক', 'খাবার কম খাচ্ছে', 'পানির ওপরে খাবি খাচ্ছে', 'এলোমেলো সাঁতার', 'পাড়ে জড়ো হচ্ছে', 'মরা মাছ দেখা গেছে']), n('mortality', 'মৃত মাছ', 'টি', { integer: true }), n('depth', 'পানির গভীরতা', 'মিটার', { max: 20 }), n('size', 'মাছের গড় দৈর্ঘ্য', 'সেমি', { max: 300, help: 'কয়েকটি মাছ মাপলে লিখুন। ওজনের জন্য নমুনা ওজন লিখুন।' }), n('exchange', 'পানি পরিবর্তন', '%', { max: 100 }), t('fertilizer', 'সার প্রয়োগ (নাম ও পরিমাণ)'), t('maintenance', 'রক্ষণাবেক্ষণ'), a()] },
  feedings: { label: 'খাদ্য প্রয়োগ', group: 'pond', fields: [d('date'), pond(), batch(REQ), r('itemId', 'মজুদ থেকে খাদ্য', 'inventory', { help: 'বেছে নিলে মজুদ থেকে নিজে কমে যাবে। পণ্যের একক কেজি বা গ্রাম হতে হবে।' }), n('kg', 'খাদ্যের পরিমাণ', 'কেজি', { required: true, min: 0.001 }), n('meals', 'দিনে কতবার', 'বার', { max: 24, integer: true }), s('appetite', 'খাওয়ার আগ্রহ', ['ভালো', 'মাঝারি', 'কম']), a()] },
  samplings: { label: 'নমুনা ওজন (স্যাম্পলিং)', group: 'pond', fields: [d('date'), pond(), batch(REQ), n('sampleCount', 'নমুনার মাছ', 'টি', { required: true, min: 1, integer: true }), n('sampleWeight', 'নমুনার মোট ওজন', 'গ্রাম', { required: true, min: 0.0001 }), n('length', 'গড় দৈর্ঘ্য', 'সেমি'), n('liveCount', 'আনুমানিক জীবিত মাছ', 'টি', { integer: true, help: 'গুনে বা অনুমানে জানা থাকলে দিন' }), a()] },
  waterTests: { label: 'পানি পরীক্ষা', group: 'pond', fields: [d('date'), t('time', 'সময়', { type: 'time' }), pond(), n('do', 'দ্রবীভূত অক্সিজেন', 'mg/L', { max: 40 }), n('ph', 'pH', '', { max: 14 }), n('temp', 'তাপমাত্রা', '°C', { max: 50 }), n('tan', 'মোট অ্যামোনিয়া নাইট্রোজেন', 'mg/L', { max: 200 }), n('no2', 'নাইট্রাইট (NO₂-N হিসেবে)', 'mg/L', { max: 200, help: 'কিটে NO₂ লেখা থাকলে মানকে ৩.২৯ দিয়ে ভাগ করে লিখুন' }), n('no3', 'নাইট্রেট (NO₃-N হিসেবে)', 'mg/L', { max: 2000, help: 'কিটে NO₃ লেখা থাকলে মানকে ৪.৪৩ দিয়ে ভাগ করে লিখুন' }), n('alk', 'ক্ষারত্ব', 'mg/L CaCO₃', { max: 2000 }), n('hard', 'খরতা', 'mg/L CaCO₃', { max: 20000 }), n('sal', 'লবণাক্ততা', 'ppt', { max: 100 }), n('secchi', 'স্বচ্ছতা (সেকি)', 'সেমি', { max: 500 }), n('turb', 'ঘোলাত্ব', 'NTU'), n('tds', 'টিডিএস', 'mg/L'), n('h2s', 'হাইড্রোজেন সালফাইড', 'mg/L', { max: 50 }), n('chl', 'ক্লোরোফিল-এ', 'µg/L'), a()] },
  harvests: { label: 'আহরণ', group: 'pond', fields: [d('date'), pond(), batch(REQ), n('kg', 'মোট ওজন', 'কেজি', { required: true, min: 0.001 }), n('count', 'মাছের সংখ্যা', 'টি', { integer: true }), s('kind', 'ধরন', ['আংশিক', 'সম্পূর্ণ'], REQ), a()] },
  biofloc: { label: 'বায়োফ্লক ডায়েরি', group: 'modern', fields: [d('date'), pond(), n('floc', 'ফ্লক ভলিউম', 'mL/L', { max: 1000 }), n('tss', 'টিএসএস', 'mg/L'), n('feed', 'খাদ্য', 'কেজি'), n('carbon', 'কার্বন উৎস', 'কেজি'), t('carbonSource', 'কার্বন উৎসের নাম'), n('sludge', 'বের করা স্লাজ', 'লিটার'), s('power', 'বিদ্যুৎ ও বায়ু সরবরাহ', ['ঠিক ছিল', 'বন্ধ হয়েছিল']), a()] },

  broodstock: { label: 'ব্রুড মাছ', group: 'hatchery', title: (x, L) => `${x.tag} ${L.species(x.speciesId)} ${x.sex}`, fields: [t('tag', 'ট্যাগ বা আইডি', REQ), species(), s('sex', 'লিঙ্গ', ['পুরুষ', 'স্ত্রী', 'অজানা'], REQ), n('weight', 'ওজন', 'কেজি', REQ), n('age', 'বয়স', 'বছর'), t('source', 'উৎস'), pond({}), s('health', 'স্বাস্থ্য', ['ভালো', 'পর্যবেক্ষণে', 'অসুস্থ', 'মৃত'], { required: true, default: 'ভালো' }), a('feedHistory', 'খাদ্যের ইতিহাস'), a()] },
  breedings: { label: 'প্রজনন রেকর্ড', group: 'hatchery', title: (x, L) => `${L.species(x.speciesId)}, ${L.date(x.date)}`, fields: [d('date'), species(), r('femaleId', 'স্ত্রী ব্রুড', 'broodstock'), r('maleId', 'পুরুষ ব্রুড', 'broodstock'), s('method', 'পদ্ধতি', ['প্রাকৃতিক', 'প্রণোদিত (হরমোন)', 'মুখে ডিম (তেলাপিয়া)'], REQ), t('agent', 'হরমোনের নাম ও লট নম্বর'), t('dose', 'প্রয়োগ করা ডোজ', { help: 'বিশেষজ্ঞের নির্দেশ অনুযায়ী যা দেওয়া হয়েছে তা লিখুন' }), t('supervisor', 'তত্ত্বাবধায়ক বিশেষজ্ঞ'), n('temp', 'পানির তাপমাত্রা', '°C', { max: 50 }), n('latency', 'ডিম ছাড়তে সময়', 'ঘণ্টা'), a()] },
  eggBatches: { label: 'ডিমের ব্যাচ', group: 'hatchery', title: (x, L) => `ডিম, ${L.date(x.date)}`, fields: [d('date'), r('breedingId', 'প্রজনন রেকর্ড', 'breedings', REQ), n('eggs', 'মোট ডিম', 'টি', { required: true, min: 1, integer: true }), n('fertilized', 'নিষিক্ত ডিম', 'টি', { integer: true, notOver: 'eggs' }), a()] },
  hatchBatches: { label: 'হ্যাচিং ব্যাচ', group: 'hatchery', title: (x, L) => `হ্যাচিং, ${L.date(x.date)}`, fields: [d('date'), r('eggBatchId', 'ডিমের ব্যাচ', 'eggBatches', REQ), t('unit', 'জার বা ট্যাংক'), n('hatchlings', 'রেণু সংখ্যা', 'টি', { required: true, integer: true }), n('hours', 'ফুটতে সময়', 'ঘণ্টা'), n('cost', 'উৎপাদন খরচ', 'টাকা'), a()] },
  fryBatches: { label: 'পোনার ব্যাচ', group: 'hatchery', title: (x, L) => `পোনা, ${L.date(x.date)}`, fields: [d('date'), r('hatchBatchId', 'হ্যাচিং ব্যাচ', 'hatchBatches', REQ), n('fry', 'ধানী পোনা', 'টি', { integer: true }), n('fingerlings', 'আঙুলে পোনা', 'টি', { integer: true }), n('transportDead', 'পরিবহনে মৃত', 'টি', { integer: true }), n('cost', 'নার্সিং খরচ', 'টাকা'), a()] },

  ingredients: { label: 'খাদ্য উপাদান', group: 'feed', fields: [t('name', 'উপাদানের নাম', REQ), pct('dm', 'শুষ্ক পদার্থ', REQ), pct('cp', 'আমিষ (শুষ্ক ভিত্তিতে)', REQ), pct('fat', 'চর্বি (শুষ্ক ভিত্তিতে)'), pct('fibre', 'আঁশ (শুষ্ক ভিত্তিতে)'), n('ge', 'মোট শক্তি', 'MJ/kg DM', { max: 45 }), n('price', 'দাম', 'টাকা/কেজি'), t('source', 'তথ্যের উৎস', { required: true, help: 'ল্যাব রিপোর্ট বা প্যাকেটের লেবেল' })] },
  formulas: { label: 'খাদ্য ফর্মুলা', group: 'feed', fields: [t('name', 'ফর্মুলার নাম', REQ), species({}), n('batchKg', 'ব্যাচের ওজন', 'কেজি'), a('mix', 'উপাদান ও শতকরা হার', REQ), n('protein', 'হিসাব করা আমিষ', '%', { max: 100 }), n('costKg', 'প্রতি কেজি খরচ', 'টাকা'), s('status', 'যাচাই', ['শিক্ষামূলক অনুমান', 'পুষ্টিবিদ যাচাই করেছেন'], { required: true, default: 'শিক্ষামূলক অনুমান' }), a()] },
  cultures: { label: 'প্লাংকটন কালচার', group: 'feed', fields: [d('date', 'শুরুর তারিখ'), s('organism', 'জীব', ['Chlorella', 'Scenedesmus', 'Moina', 'Daphnia', 'Rotifer', 'Copepod', 'Infusoria', 'Artemia', 'অন্যান্য'], REQ), t('vessel', 'পাত্র'), n('volume', 'আয়তন', 'লিটার'), n('density', 'শুরুর ঘনত্ব', 'টি/লিটার'), t('medium', 'খাদ্য বা মাধ্যম'), n('harvest', 'মোট আহরণ', 'গ্রাম'), s('status', 'অবস্থা', ['চলমান', 'আহরিত', 'ভেঙে পড়েছে', 'দূষিত']), a()] },

  diseases: { label: 'রোগের রেকর্ড', group: 'health', title: (x, L) => `${L.date(x.date)}, ${x.signs?.slice(0, 30) ?? ''}`, fields: [d('date'), pond(), batch(), a('signs', 'লক্ষণ', REQ), t('suspected', 'সন্দেহ করা রোগ'), n('affected', 'আক্রান্ত মাছ', 'টি', { integer: true }), n('dead', 'মৃত মাছ', 'টি', { integer: true }), s('confirmed', 'নিশ্চিত হয়েছে?', ['না, প্রাথমিক সন্দেহ', 'হ্যাঁ, ল্যাব পরীক্ষায়', 'হ্যাঁ, বিশেষজ্ঞ দেখেছেন'], { required: true, default: 'না, প্রাথমিক সন্দেহ' }), t('expert', 'বিশেষজ্ঞের নাম'), { key: 'photo', label: 'ছবি (শুধু এই ফোনে থাকে)', type: 'photo' }, a()] },
  treatments: { label: 'চিকিৎসা ও প্রয়োগ', group: 'health', fields: [d('date'), pond(), r('diseaseId', 'রোগের রেকর্ড', 'diseases'), t('product', 'পণ্যের নাম', REQ), t('active', 'সক্রিয় উপাদান'), t('amount', 'প্রয়োগ করা পরিমাণ', REQ), t('prescriber', 'কে পরামর্শ দিয়েছেন', REQ), n('withdrawal', 'আহরণ নিষেধ (withdrawal)', 'দিন', { integer: true, help: 'লেবেল দেখে লিখুন' }), a()] },
  chemicals: { label: 'রাসায়নিক ও ওষুধ লাইব্রেরি', group: 'health', fields: [t('generic', 'জেনেরিক নাম', REQ), t('brand', 'বাণিজ্যিক নাম'), t('active', 'সক্রিয় উপাদান'), t('maker', 'প্রস্তুতকারক'), t('species', 'অনুমোদিত প্রজাতি'), t('purpose', 'অনুমোদিত কাজ'), t('concentration', 'অনুমোদিত মাত্রা (লেবেল থেকে)'), a('label', 'লেবেলের নির্দেশ'), t('method', 'প্রয়োগ পদ্ধতি'), a('safety', 'সতর্কতা'), n('withdrawal', 'withdrawal period', 'দিন', { integer: true }), t('envRisk', 'পরিবেশ ঝুঁকি'), t('source', 'অনুমোদনের উৎস', { help: 'মৎস্য অধিদপ্তরের চিঠি, তালিকা বা নিবন্ধন নম্বর' }), d('checked', 'শেষ যাচাইয়ের তারিখ', { required: false }), s('status', 'অনুমোদনের অবস্থা', ['যাচাই করা হয়নি', 'অনুমোদিত (উৎস আছে)', 'সীমিত ব্যবহার', 'নিষিদ্ধ'], { required: true, default: 'যাচাই করা হয়নি' })] },
  probiotics: { label: 'প্রোবায়োটিক প্রয়োগ', group: 'health', fields: [d('date'), pond(), t('product', 'পণ্যের নাম', REQ), t('strain', 'ব্যাকটেরিয়া / স্ট্রেইন'), t('lot', 'লট নম্বর'), d('expiry', 'মেয়াদ শেষ', { required: false }), t('amount', 'পরিমাণ (লেবেল অনুযায়ী)', REQ), t('before', 'প্রয়োগের আগে পানির অবস্থা'), t('after', 'প্রয়োগের পরে পানির অবস্থা'), a()] },

  inventory: { label: 'মজুদ পণ্য', group: 'business', fields: [t('name', 'পণ্যের নাম', REQ), s('category', 'শ্রেণি', ['খাদ্য', 'সার', 'চুন', 'প্রোবায়োটিক', 'ওষুধ', 'টেস্ট কিট', 'যন্ত্রপাতি', 'খুচরা যন্ত্রাংশ'], REQ), s('unit', 'একক', ['কেজি', 'গ্রাম', 'লিটার', 'মিলি', 'টি', 'প্যাকেট'], REQ), n('minStock', 'এর নিচে নামলে সতর্ক করুন'), a()] },
  stockMoves: { label: 'ক্রয় ও ব্যবহার', group: 'business', fields: [d('date'), r('itemId', 'পণ্য', 'inventory', REQ), s('kind', 'ধরন', ['ক্রয়', 'ব্যবহার', 'নষ্ট'], REQ), n('qty', 'পরিমাণ', '', { required: true, min: 0.0001 }), n('price', 'মোট দাম', 'টাকা'), r('supplierId', 'সরবরাহকারী', 'suppliers'), d('expiry', 'মেয়াদ শেষ', { required: false }), a()] },
  expenses: { label: 'খরচ', group: 'business', fields: [d('date'), r('farmId', 'খামার', 'farms', REQ), pond({}), batch(), s('category', 'খাত', ['পুকুর প্রস্তুতি', 'পুকুর ভাড়া', 'পুকুর খনন', 'পোনা', 'খাদ্য', 'শ্রমিক', 'বিদ্যুৎ', 'জ্বালানি', 'পানি', 'চুন', 'সার', 'ওষুধ', 'প্রোবায়োটিক', 'যন্ত্রপাতি', 'পরিবহন', 'আহরণ', 'বাজারজাত', 'অন্যান্য'], REQ), n('amount', 'টাকা', 'টাকা', REQ), a()] },
  sales: { label: 'বিক্রি', group: 'business', fields: [d('date'), r('farmId', 'খামার', 'farms', REQ), pond({}), batch(), n('kg', 'পরিমাণ', 'কেজি', REQ), n('price', 'দর', 'টাকা/কেজি', REQ), t('buyer', 'ক্রেতা'), a()] },

  notifications: { label: 'মনে করিয়ে দিন', group: 'farm', fields: [d('date', 'কবে'), t('title', 'কী কাজ', REQ), pond({}), s('done', 'অবস্থা', ['বাকি', 'শেষ'], { required: true, default: 'বাকি' }), a()] },
  calcs: { label: 'সংরক্ষিত হিসাব', group: 'farm', readOnly: true, fields: [d('date'), t('calc', 'ক্যালকুলেটর'), t('title', 'শিরোনাম'), a('summary', 'ফলাফল')] },
  progress: { label: 'পাঠের অগ্রগতি', group: 'system', hidden: true, fields: [t('lessonId', 'পাঠ', REQ), n('score', 'স্কোর'), n('total', 'মোট'), d('date')] },
  reviews: { label: 'বিষয়বস্তু পর্যালোচনা', group: 'system', hidden: true, fields: [d('date'), t('contentId', 'বিষয়', REQ), t('reviewer', 'পর্যালোচকের নাম', REQ), t('position', 'পদবি ও প্রতিষ্ঠান', REQ), s('verdict', 'মতামত', ['সঠিক', 'সংশোধন দরকার', 'ব্যবহার অনুপযুক্ত'], REQ), a()] },
};

export const STORES = Object.keys(SCHEMA);

// Relationships: [child store, field, parent store]
export const RELATIONS = STORES.flatMap(st => SCHEMA[st].fields.filter(f => f.type === 'ref').map(f => [st, f.key, f.ref]));

const blank = v => v === undefined || v === null || v === '';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Returns { field: message }. An empty object means the record is valid. */
export function validate(store, rec) {
  const errors = {};
  for (const f of SCHEMA[store].fields) {
    const v = rec[f.key];
    if (blank(v)) { if (f.required) errors[f.key] = `${f.label} দিতে হবে`; continue; }
    if (f.type === 'number') {
      if (typeof v !== 'number' || !Number.isFinite(v)) { errors[f.key] = 'সঠিক সংখ্যা লিখুন'; continue; }
      if (f.min !== undefined && v < f.min) errors[f.key] = f.min === 0 ? 'শূন্যের কম হতে পারে না' : `কমপক্ষে ${digits(f.min)} হতে হবে`;
      else if (f.max !== undefined && v > f.max) errors[f.key] = `সর্বোচ্চ ${digits(f.max)} হতে পারে`;
      else if (f.integer && !Number.isInteger(v)) errors[f.key] = 'পূর্ণ সংখ্যা লিখুন';
      else if (f.notOver && !blank(rec[f.notOver]) && v > rec[f.notOver]) errors[f.key] = `${SCHEMA[store].fields.find(x => x.key === f.notOver).label} এর চেয়ে বেশি হতে পারে না`;
    } else if (f.type === 'date' && (!DATE.test(v) || Number.isNaN(Date.parse(v)))) errors[f.key] = 'সঠিক তারিখ দিন';
    else if (f.type === 'select' && !f.options.includes(v)) errors[f.key] = 'তালিকা থেকে বেছে নিন';
  }
  return errors;
}
