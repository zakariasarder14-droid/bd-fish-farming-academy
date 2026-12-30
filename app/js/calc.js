// Calculation engine. No screen code here, so tests can call every calculator directly.
import { FEED_TABLES, feedRate, PROTEIN_NEED } from '../data/feed.js';
import { PROTOCOLS, HORMONE_WARNING } from '../data/protocols.js';

/* ---------- numbers and units ---------- */
export const DEC_M2 = 40.4686;           // 1 decimal (শতাংশ) in square metres
export const UNITS = {
  area: { 'শতাংশ': DEC_M2, 'বর্গমিটার': 1, 'বর্গফুট': 0.09290304, 'বিঘা (৩৩ শতাংশ)': 33 * DEC_M2, 'একর': 4046.86, 'হেক্টর': 10000 },
  length: { 'মিটার': 1, 'ফুট': 0.3048, 'হাত (১.৫ ফুট)': 0.4572 },
  mass: { 'কেজি': 1, 'গ্রাম': 0.001, 'মণ (৪০ কেজি)': 40, 'মেট্রিক টন': 1000 },
  volume: { 'ঘনমিটার': 1, 'লিটার': 0.001, 'ঘনফুট': 0.0283168 },
};
export const convert = (kind, value, from, to) => value * UNITS[kind][from] / UNITS[kind][to];

export const bn = (v, digits = 2) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : v.toLocaleString('bn-BD', { maximumFractionDigits: Math.abs(v) < 0.1 && v !== 0 ? Math.max(digits, 4) : digits }));
const BN = '০১২৩৪৫৬৭৮৯';
/** Accepts Bengali or English digits and thousands commas. Returns undefined when blank, NaN when not a number. */
export function parseNum(text) {
  const x = String(text ?? '').trim().replace(/[০-৯]/g, c => BN.indexOf(c)).replace(/,/g, '');
  return x === '' ? undefined : /^-?(\d+\.?\d*|\.\d+)$/.test(x) ? Number(x) : NaN;
}

/* ---------- formulas ---------- */
export const F = {
  biomass: (count, survival, grams) => count * survival / 100 * grams / 1000,
  fcr: (feed, gain) => feed / gain,
  sgr: (w1, w2, days) => (Math.log(w2) - Math.log(w1)) / days * 100,
  pct: (part, whole) => part / whole * 100,
  nh3Fraction: (ph, temp) => 1 / (10 ** (0.09018 + 2729.92 / (273.2 + temp) - ph) + 1),
  /** Daily feed with growth. rate is a % or a function of the day's biomass. Returns { days: [kg per day], total, endBiomass }. */
  feedPlan(biomass, rate, fcr, days) {
    const out = []; let b = biomass;
    for (let i = 0; i < days; i++) { const f = b * (typeof rate === 'function' ? rate(b) : rate) / 100; out.push(f); if (fcr > 0) b += f / fcr; }
    return { days: out, total: out.reduce((x, y) => x + y, 0), endBiomass: b };
  },
  bioflocCarbon(feedKg, protein, targetCN, sourceC, feedC = 50) {
    const nitrogen = feedKg * protein / 100 * 0.16;
    const feedCN = (feedC / 100) / (protein / 100 * 0.16);
    return { nitrogen, feedCN, source: Math.max(0, (targetCN - feedCN) * nitrogen / (sourceC / 100)) };
  },
  /** Salt to reach a chloride:nitrite ratio. NaCl is 60.66% chloride. */
  nitriteSalt(volume, nitrite, chloride, ratio) {
    const need = Math.max(0, ratio * nitrite - chloride);
    return { chloride: need, saltKg: need / 0.6066 * volume / 1000 };
  },
  mix(rows) {
    const sum = k => rows.reduce((x, r) => x + r.pct / 100 * (r[k] ?? 0), 0);
    const asFed = k => rows.reduce((x, r) => x + r.pct / 100 * r.dm / 100 * (r[k] ?? 0), 0);
    return { pct: rows.reduce((x, r) => x + r.pct, 0), dm: sum('dm'), protein: asFed('cp'), fat: asFed('fat'), fibre: asFed('fibre'), energy: asFed('ge'), cost: sum('price') };
  },
  pearson(target, low, high) { const a = target - low, b = high - target; return { high: a / (a + b) * 100, low: b / (a + b) * 100 }; },
  profit(revenue, operating, capital, kg) {
    const total = operating + capital, net = revenue - total;
    return { total, gross: revenue - operating, net, margin: revenue ? net / revenue * 100 : null, roi: total ? net / total * 100 : null, costKg: kg ? total / kg : null };
  },
};

/* ---------- calculator definitions ---------- */
const i = (key, label, unit, o = {}) => ({ key, label, unit, type: 'number', min: 0, ...o });
const pick = (key, label, options, o = {}) => ({ key, label, type: 'select', options, ...o });
const P = { max: 100 };
const POS = { min: 0.000001 };
const o = (label, value, unit = '', digits = 2) => ({ label, value, unit, digits });
const area = i('area', 'পুকুরের আয়তন', 'শতাংশ', { ...POS, units: 'area', base: 'শতাংশ' });
const depth = i('depth', 'গড় গভীরতা', 'মিটার', { ...POS, units: 'length', base: 'মিটার', max: 30 });
const vol = v => v.area * DEC_M2 * v.depth;
const EST = 'এটি অনুমান। মাঠে মেপে মিলিয়ে নিন।';
const def = ['definition'];
const list = [];
const add = (id, group, title, use, c) => list.push({ id, group, title, use, refs: def, warnings: [], ...c });

add('area', 'pond', 'পুকুরের আয়তন', 'দৈর্ঘ্য ও প্রস্থ থেকে শতাংশ, একর ও হেক্টর', {
  inputs: [i('length', 'গড় দৈর্ঘ্য', 'মিটার', { ...POS, units: 'length', base: 'মিটার' }), i('width', 'গড় প্রস্থ', 'মিটার', { ...POS, units: 'length', base: 'মিটার' })],
  formula: 'আয়তন = দৈর্ঘ্য × প্রস্থ; ১ শতাংশ = ৪০.৪৭ বর্গমিটার', example: { length: 50, width: 30 },
  meaning: 'পাড় বাদ দিয়ে শুধু পানির অংশ মাপুন। চুন, সার ও পোনার সব হিসাব এই আয়তনে হয়।',
  run: v => { const m = v.length * v.width; return { out: [o('আয়তন', m / DEC_M2, 'শতাংশ'), o('আয়তন', m, 'বর্গমিটার'), o('আয়তন', m / 4046.86, 'একর', 3), o('আয়তন', m / 10000, 'হেক্টর', 4)], steps: [`${bn(v.length)} × ${bn(v.width)} = ${bn(m)} বর্গমিটার`, `${bn(m)} ÷ ৪০.৪৭ = ${bn(m / DEC_M2)} শতাংশ`] }; } });

add('volume', 'pond', 'পানির পরিমাণ', 'পুকুরে মোট কত পানি আছে', {
  inputs: [area, depth], formula: 'পানি = আয়তন (বর্গমিটার) × গড় গভীরতা', example: { area: 33, depth: 1.5 },
  meaning: 'কয়েক জায়গায় গভীরতা মেপে গড় নিন। পানিতে কিছু প্রয়োগ করতে হলে এই হিসাব লাগে।',
  run: v => { const q = vol(v); return { out: [o('পানি', q, 'ঘনমিটার'), o('পানি', q * 1000, 'লিটার', 0)], steps: [`${bn(v.area)} শতাংশ × ৪০.৪৭ = ${bn(v.area * DEC_M2)} বর্গমিটার`, `× ${bn(v.depth)} মিটার = ${bn(q)} ঘনমিটার`] }; } });

add('lime', 'pond', 'চুনের পরিমাণ', 'মাটির ধরন অনুযায়ী পুকুর প্রস্তুতির পাথুরে চুন', {
  inputs: [area, pick('soil', 'মাটির ধরন ও pH', ['দোআঁশ, pH ৫–৭', 'এঁটেল, pH ৪–৬', 'লাল মাটি, pH ৩–৫'])],
  formula: 'চুন = আয়তন × প্রতি শতাংশের হার', example: { area: 33, soil: 'দোআঁশ, pH ৫–৭' }, refs: ['csisa'],
  meaning: 'হার পাথুরে (কুইক) চুনের। পোড়া চুন মানুষের চোখ ও ত্বক পোড়ায়।',
  warnings: ['চুন গোলানোর সময় চোখ, নাক ও হাত ঢেকে রাখুন। গরম হয়ে ফুটতে থাকে।', 'মাটির pH মেপে নিশ্চিত হোন। মাছ থাকা পুকুরে একবারে সব চুন দেবেন না।'],
  run: v => { const [lo, hi] = { 'দোআঁশ, pH ৫–৭': [1, 2], 'এঁটেল, pH ৪–৬': [4, 4], 'লাল মাটি, pH ৩–৫': [6, 6] }[v.soil]; return { out: [o('সর্বনিম্ন', v.area * lo, 'কেজি'), o('সর্বোচ্চ', v.area * hi, 'কেজি')], steps: [`${bn(v.area)} × ${bn(lo)}${hi > lo ? `–${bn(hi)}` : ''} কেজি/শতাংশ`] }; } });

add('stocking', 'stock', 'পোনা মজুদ', 'মোট পোনা এবং প্রজাতিভিত্তিক সংখ্যা', {
  inputs: [area, pick('model', 'চাষের মডেল', ['কার্প মিশ্র: মডেল ১', 'কার্প মিশ্র: মডেল ৩ (সরপুঁটি ছাড়া)', 'নিজের ঘনত্ব দেব']), i('density', 'নিজের ঘনত্ব', 'টি/শতাংশ', { optional: true, help: 'শুধু শেষ বিকল্পে লাগে' })],
  formula: 'পোনা = আয়তন × প্রতি শতাংশের ঘনত্ব', example: { area: 33, model: 'কার্প মিশ্র: মডেল ১' }, refs: ['csisa'],
  meaning: 'সারা বছর পানি থাকে এমন পুকুরের মডেল। ৪–৬ ইঞ্চির বড় পোনা দিলে সংখ্যা ২৫% কমানো যায়।',
  warnings: ['ঘনত্ব বাড়ালে অক্সিজেন ঘাটতি ও রোগের ঝুঁকি বাড়ে। বায়ু সঞ্চালন ছাড়া বেশি পোনা ছাড়বেন না।'],
  run: v => {
    const M = { 'কার্প মিশ্র: মডেল ১': [['সিলভার কার্প', 8, 12], ['কাতলা', 4, 8], ['রুই', 8, 12], ['মৃগেল', 4, 8], ['কমন কার্প', 2, 4], ['গ্রাস কার্প', 2, 3], ['সরপুঁটি', 10, 15]], 'কার্প মিশ্র: মডেল ৩ (সরপুঁটি ছাড়া)': [['সিলভার কার্প', 10, 15], ['কাতলা', 4, 8], ['রুই', 10, 15], ['মৃগেল', 6, 8], ['কমন কার্প', 4, 6], ['গ্রাস কার্প', 2, 3]] }[v.model];
    if (!M) { if (!(v.density > 0)) throw new Error('নিজের ঘনত্ব লিখুন'); return { out: [o('মোট পোনা', v.area * v.density, 'টি', 0)], steps: [`${bn(v.area)} × ${bn(v.density)}`] }; }
    const lo = M.reduce((x, r) => x + r[1], 0), hi = M.reduce((x, r) => x + r[2], 0);
    return { out: [o('মোট পোনা, সর্বনিম্ন', v.area * lo, 'টি', 0), o('মোট পোনা, সর্বোচ্চ', v.area * hi, 'টি', 0)], steps: M.map(([n, a, b]) => `${n}: ${bn(a)}–${bn(b)} টি/শতাংশ = ${bn(v.area * a, 0)}–${bn(v.area * b, 0)} টি`) };
  } });

const bioIn = [i('count', 'মজুদ মাছ', 'টি', { ...POS }), i('survival', 'বেঁচে থাকার হার', '%', P), i('weight', 'গড় ওজন', 'গ্রাম', { ...POS })];
add('biomass', 'stock', 'মোট মাছের ওজন (বায়োমাস)', 'পুকুরে এখন কত কেজি মাছ আছে', {
  inputs: bioIn, formula: 'বায়োমাস = সংখ্যা × বেঁচে থাকার হার × গড় ওজন', example: { count: 1500, survival: 90, weight: 200 },
  meaning: 'খাদ্যের পরিমাণ এই ওজনের ওপর নির্ভর করে। ১৫–৩০ দিন পরপর নমুনা ওজন নিন।', warnings: [EST],
  run: v => { const b = F.biomass(v.count, v.survival, v.weight); return { out: [o('বায়োমাস', b, 'কেজি'), o('জীবিত মাছ', v.count * v.survival / 100, 'টি', 0)], steps: [`${bn(v.count)} × ${bn(v.survival)}% × ${bn(v.weight)} গ্রাম = ${bn(b)} কেজি`] }; } });

const feedSpecies = Object.fromEntries(Object.entries(FEED_TABLES).filter(([, t]) => !t.shrimp).map(([k, t]) => [t.label, k]));
const OWN = 'অন্য প্রজাতি: নিজে হার দেব';
const feedIn = [pick('table', 'প্রজাতি', [...Object.keys(feedSpecies), OWN]), ...bioIn, i('rate', 'খাদ্যের হার', '% দৈনিক', { optional: true, max: 100, help: 'খাদ্যের প্যাকেট বা মৎস্য কর্মকর্তার দেওয়া হার। দিলে সারণির বদলে এটি ব্যবহার হবে।' }), i('price', 'খাদ্যের দাম', 'টাকা/কেজি', { optional: true }), i('meals', 'দিনে কতবার খাওয়াবেন', 'বার', { optional: true, min: 1, max: 24 }), i('have', 'হাতে কত খাদ্য আছে', 'কেজি', { optional: true, help: 'কত দিন চলবে তা দেখাবে' })];
// Weight classes of Tacon 1987, Table 16. Used only to name the life stage.
const stageOf = g => (g <= 0.5 ? 'রেণু (০.৫ গ্রাম পর্যন্ত)' : g <= 10 ? 'আঙুলে (০.৫–১০ গ্রাম)' : g <= 50 ? 'কিশোর (১০–৫০ গ্রাম)' : 'বাড়ন্ত (৫০ গ্রামের বেশি)');
function feedCalc(v, days) {
  let lo, hi, src = 'আপনার দেওয়া হার', stage, table;
  if (v.rate > 0) lo = hi = v.rate;
  else {
    const t = FEED_TABLES[feedSpecies[v.table]];
    if (!t) throw new Error('এই প্রজাতির যাচাই করা খাদ্য সারণি নেই। প্যাকেটের হার লিখুন।');
    const hit = feedRate(t.species[0], v.weight);
    if (!hit) throw new Error('এই ওজনের জন্য সারণিতে মান নেই। প্যাকেটের হার লিখুন।');
    [, , lo, hi] = hit.row; src = t.label; table = t; stage = `${bn(hit.row[0])}–${bn(hit.row[1])} গ্রাম`;
  }
  const b = F.biomass(v.count, v.survival, v.weight), mid = (lo + hi) / 2;
  // As the fish grow they move to the next weight class, so the table is read again for every day.
  const rateAt = now => { const hit = table && b > 0 && feedRate(table.species[0], v.weight * now / b); return hit ? (hit.row[2] + hit.row[3]) / 2 : mid; };
  const plan = F.feedPlan(b, rateAt, v.fcr ?? 0, days);
  const out = days === 1 ? [o('দৈনিক খাদ্য', plan.total, 'কেজি')] : [o(`${bn(days)} দিনের খাদ্য`, plan.total, 'কেজি'), o('প্রথম দিন', plan.days[0], 'কেজি'), o('শেষ দিন', plan.days.at(-1), 'কেজি')];
  if (days === 1 && hi > lo) out.push(o('পরিসর, কম', b * lo / 100, 'কেজি'), o('পরিসর, বেশি', b * hi / 100, 'কেজি'));
  if (v.price > 0) out.push(o('খাদ্যের খরচ', plan.total * v.price, 'টাকা', 0));
  if (v.meals > 0) out.push(o('প্রতিবারে (প্রথম দিন)', plan.days[0] / v.meals, 'কেজি', 3));
  if (v.have >= 0 && plan.total > 0) { let left = v.have, n = 0; for (const f of F.feedPlan(b, rateAt, v.fcr ?? 0, 730).days) { if (left < f) break; left -= f; n++; } out.push(o('হাতের খাদ্যে চলবে', n, 'দিন', 0)); }
  return { out, steps: [`বায়োমাস = ${bn(b)} কেজি`, `ধাপ: ${stageOf(v.weight)}`, `হার: ${bn(lo)}${hi > lo ? `–${bn(hi)}` : ''}% (${src}${stage ? `, ${stage}` : ''})`, days === 1 ? `${bn(b)} × ${bn(mid)}% = ${bn(plan.total)} কেজি` : `প্রতিদিন খাদ্য ÷ FCR হারে ওজন বাড়বে এবং ওজনের ধাপ বদলালে হারও বদলাবে ধরে ${bn(days)} দিনের যোগফল`] };
}
const feedWarn = ['মাছ পানির ওপরে খাবি খেলে, মেঘলা দিনে বা পানি গাঢ় সবুজ হলে খাদ্য কমান বা বন্ধ রাখুন।', 'অবশিষ্ট খাদ্য দেখে পরিমাণ সমন্বয় করুন।'];
for (const [id, title, days] of [['feed-day', 'দৈনিক খাদ্য', 1], ['feed-week', 'সাপ্তাহিক খাদ্য', 7], ['feed-month', 'মাসিক খাদ্য (৩০ দিন)', 30]]) {
  const eg = { table: Object.keys(feedSpecies)[0], count: 1000, survival: 90, weight: 100, price: 60, ...(days > 1 && { fcr: 2 }) };
  add(id, 'feed', title, days === 1 ? 'আজ কত কেজি খাদ্য লাগবে' : 'মাছের বৃদ্ধি ধরে খাদ্য কেনার পরিকল্পনা', {
    inputs: days === 1 ? feedIn : [...feedIn, i('fcr', 'আনুমানিক FCR', '', { ...POS, help: '১ কেজি মাছ বাড়তে কত কেজি খাদ্য লাগে। নিজের আগের রেকর্ড থেকে নিন।' })],
    formula: days === 1 ? 'খাদ্য = বায়োমাস × দৈনিক হার' : 'প্রতিদিনের খাদ্য যোগ; পরদিনের বায়োমাস = আগের বায়োমাস + খাদ্য ÷ FCR',
    example: eg, refs: ['csisa', 'fao-feed'], warnings: feedWarn, meaning: 'প্রজাতি ও ওজন অনুযায়ী হার বদলায়। এক প্রজাতির হার অন্য প্রজাতিতে ব্যবহার করবেন না। হার বয়সে নয়, গড় ওজনে ঠিক হয়। রেণু ও ব্রুড মাছের হার সারণিতে নেই; সেখানে নিজের হার দিতে হবে।', run: v => feedCalc(v, days) });
}

add('fcr', 'feed', 'খাদ্য রূপান্তর হার (FCR)', '১ কেজি মাছ বাড়াতে কত খাদ্য লেগেছে', {
  inputs: [i('feed', 'মোট খাদ্য', 'কেজি', POS), i('start', 'শুরুর মোট ওজন', 'কেজি'), i('end', 'শেষের মোট ওজন (আহরণসহ)', 'কেজি', POS)],
  formula: 'FCR = মোট খাদ্য ÷ (শেষ ওজন − শুরুর ওজন)', example: { feed: 900, start: 50, end: 550 }, meaning: 'FCR যত কম, খাদ্য তত ভালো কাজে লেগেছে। নিজের আগের ব্যাচের সঙ্গে তুলনা করুন।',
  run: v => { const g = v.end - v.start; if (!(g > 0)) throw new Error('শেষ ওজন শুরুর ওজনের চেয়ে বেশি হতে হবে'); return { out: [o('FCR', F.fcr(v.feed, g)), o('ওজন বৃদ্ধি', g, 'কেজি')], steps: [`${bn(v.feed)} ÷ (${bn(v.end)} − ${bn(v.start)}) = ${bn(F.fcr(v.feed, g))}`] }; } });

const growth = { inputs: [i('w1', 'শুরুর গড় ওজন', 'গ্রাম', POS), i('w2', 'শেষ গড় ওজন', 'গ্রাম', POS), i('days', 'দিন', 'দিন', { min: 1 })],
  run: v => { const g = v.w2 - v.w1; return { out: [o('SGR', F.sgr(v.w1, v.w2, v.days), '%/দিন'), o('দৈনিক বৃদ্ধি', g / v.days, 'গ্রাম/দিন', 3), o('সাপ্তাহিক বৃদ্ধি', g / v.days * 7, 'গ্রাম/সপ্তাহ')], steps: [`(ln ${bn(v.w2)} − ln ${bn(v.w1)}) ÷ ${bn(v.days)} × ১০০`, `(${bn(v.w2)} − ${bn(v.w1)}) ÷ ${bn(v.days)} = ${bn(g / v.days, 3)} গ্রাম/দিন`] }; } };
add('sgr', 'stock', 'বৃদ্ধির হার (SGR)', 'প্রতিদিন কত শতাংশ বাড়ছে', { ...growth, formula: 'SGR = (ln শেষ ওজন − ln শুরুর ওজন) ÷ দিন × ১০০', example: { w1: 10, w2: 100, days: 60 }, meaning: 'ছোট মাছের SGR স্বাভাবিকভাবেই বেশি। একই আকারের মাছের মধ্যে তুলনা করুন।' });

for (const [id, title, label, name] of [['survival', 'বেঁচে থাকার হার', 'জীবিত মাছ', 'বেঁচে থাকার হার'], ['mortality', 'মৃত্যুহার', 'মৃত মাছ', 'মৃত্যুহার']])
  add(id, 'stock', title, 'মজুদের তুলনায় শতকরা হার', { inputs: [i('stocked', 'মজুদ মাছ', 'টি', POS), i('n', label, 'টি')], formula: `${name} = ${label} ÷ মজুদ × ১০০`, example: { stocked: 1000, n: id === 'survival' ? 850 : 150 }, meaning: 'হঠাৎ মৃত্যু বাড়লে জরুরি সাহায্য দেখুন।',
    run: v => { if (v.n > v.stocked) throw new Error(`${label} মজুদের চেয়ে বেশি হতে পারে না`); const p = F.pct(v.n, v.stocked); return { out: [o(name, p, '%'), o(id === 'survival' ? 'মৃত্যুহার' : 'বেঁচে থাকার হার', 100 - p, '%')], steps: [`${bn(v.n)} ÷ ${bn(v.stocked)} × ১০০ = ${bn(p)}%`] }; } });

add('eggs', 'hatchery', 'ডিমের পরিমাণ', 'প্রকাশিত হার বা নমুনা গুনে মোট ডিম', {
  inputs: [pick('sp', 'প্রজাতি', ['রুই', 'কাতলা', 'মৃগেল', 'নমুনা গুনেছি']), i('kg', 'স্ত্রী মাছের মোট ওজন', 'কেজি', { optional: true }), i('sample', 'প্রতি মিলি ডিম (নমুনা)', 'টি/মিলি', { optional: true }), i('ml', 'মোট ডিমের আয়তন', 'মিলি', { optional: true })],
  formula: 'ডিম = ওজন × প্রতি কেজির ডিম, অথবা নমুনা × আয়তন', example: { sp: 'রুই', kg: 10 }, refs: ['fao-rohu', 'fao-catla', 'fao-mrigal'], warnings: [EST], meaning: 'নমুনা গুনে হিসাব করা বেশি নির্ভরযোগ্য।',
  run: v => { const R = { 'রুই': [200000, 300000], 'কাতলা': [100000, 200000], 'মৃগেল': [100000, 150000] }[v.sp]; if (!R) { if (!(v.sample > 0 && v.ml > 0)) throw new Error('নমুনার সংখ্যা ও আয়তন দিন'); return { out: [o('মোট ডিম', v.sample * v.ml, 'টি', 0)], steps: [`${bn(v.sample)} × ${bn(v.ml)}`] }; } if (!(v.kg > 0)) throw new Error('স্ত্রী মাছের ওজন দিন'); return { out: [o('সর্বনিম্ন', v.kg * R[0], 'টি', 0), o('সর্বোচ্চ', v.kg * R[1], 'টি', 0)], steps: [`${bn(v.kg)} কেজি × ${bn(R[0])}–${bn(R[1])} ডিম/কেজি`] }; } });

for (const [id, title, whole, part] of [['fertilization', 'নিষেকের হার', 'গোনা ডিম', 'নিষিক্ত ডিম'], ['hatching', 'ডিম ফোটার হার', 'নিষিক্ত ডিম', 'ফোটা রেণু']])
  add(id, 'hatchery', title, `${part} কত শতাংশ`, { inputs: [i('whole', whole, 'টি', POS), i('part', part, 'টি')], formula: `${title} = ${part} ÷ ${whole} × ১০০`, example: id === 'hatching' ? { whole: 800, part: 720 } : { whole: 1000, part: 800 }, refs: id === 'hatching' ? def : ['fao-breeding'], meaning: id === 'hatching' ? 'আগের ব্যাচের সঙ্গে তুলনা করুন।' : 'অনিষিক্ত ডিম সাদা ও ঘোলা হয়ে যায়। FAO পুস্তিকা ৮০% নিষেক ধরে হাপায় ডিমের পরিমাণ ঠিক করে; এটি সব খামারের মানদণ্ড নয়।',
    run: v => { if (v.part > v.whole) throw new Error(`${part} ${whole} এর চেয়ে বেশি হতে পারে না`); const p = F.pct(v.part, v.whole); return { out: [o(title, p, '%'), o('নষ্ট', v.whole - v.part, 'টি', 0)], steps: [`${bn(v.part)} ÷ ${bn(v.whole)} × ১০০ = ${bn(p)}%`] }; } });

add('fry', 'hatchery', 'ধানী পোনা উৎপাদন', 'ডিম থেকে ধানী পর্যন্ত আনুমানিক সংখ্যা', {
  inputs: [i('eggs', 'মোট ডিম', 'টি', POS), i('fert', 'নিষেকের হার', '%', P), i('hatch', 'ফোটার হার', '%', P), i('surv', 'রেণু থেকে ধানী বেঁচে থাকার হার', '%', P), i('cost', 'মোট খরচ', 'টাকা', { optional: true })],
  formula: 'পোনা = ডিম × নিষেক × ফোটা × বেঁচে থাকা', example: { eggs: 1000000, fert: 80, hatch: 90, surv: 40, cost: 50000 }, refs: ['fao-rohu'], warnings: [EST], meaning: 'রুই ও মৃগেলে নার্সারি পর্যায়ে ৩০–৫০% বেঁচে থাকে (FAO)।',
  run: v => { const h = v.eggs * v.fert / 100 * v.hatch / 100, f = h * v.surv / 100; return { out: [o('রেণু', h, 'টি', 0), o('ধানী পোনা', f, 'টি', 0), ...(v.cost > 0 && f ? [o('প্রতি হাজারে খরচ', v.cost / f * 1000, 'টাকা')] : [])], steps: [`${bn(v.eggs)} × ${bn(v.fert)}% × ${bn(v.hatch)}% = ${bn(h, 0)} রেণু`, `× ${bn(v.surv)}% = ${bn(f, 0)} ধানী`] }; } });

add('fingerling', 'hatchery', 'আঙুলে পোনা ও পরিবহন', 'ধানী থেকে আঙুলে এবং পরিবহন ক্ষতি', {
  inputs: [i('fry', 'ধানী পোনা', 'টি', POS), i('surv', 'বেঁচে থাকার হার', '%', P), i('dead', 'পরিবহনে মৃত্যু', '%', P), i('cost', 'মোট খরচ', 'টাকা', { optional: true })],
  formula: 'বিক্রিযোগ্য পোনা = ধানী × বেঁচে থাকা × (১ − পরিবহন মৃত্যু)', example: { fry: 100000, surv: 65, dead: 5, cost: 60000 }, refs: ['fao-rohu'], warnings: [EST], meaning: 'রুইজাতীয় মাছে এই পর্যায়ে ৬০–৭০% বেঁচে থাকে (FAO)।',
  run: v => { const a = v.fry * v.surv / 100, b = a * (1 - v.dead / 100); return { out: [o('আঙুলে পোনা', a, 'টি', 0), o('পরিবহনের পরে জীবিত', b, 'টি', 0), ...(v.cost > 0 && b ? [o('প্রতি পোনার খরচ', v.cost / b, 'টাকা')] : [])], steps: [`${bn(v.fry)} × ${bn(v.surv)}% = ${bn(a, 0)}`, `× (১০০ − ${bn(v.dead)})% = ${bn(b, 0)}`] }; } });

add('hatchery-capacity', 'hatchery', 'হ্যাচারির ধারণক্ষমতা', 'ট্যাংকে কত ডিম ও কত ব্রুড রাখা যাবে', {
  inputs: [i('inc', 'হ্যাচিং ট্যাংকের পানি', 'ঘনমিটার'), i('breed', 'প্রজনন ট্যাংকের পানি', 'ঘনমিটার'), i('batches', 'মৌসুমে কতবার', 'বার', { min: 1 })],
  formula: 'ডিম = আয়তন × ৭–৮ লাখ; ব্রুড = আয়তন × ৩–৫ কেজি', example: { inc: 2, breed: 20, batches: 10 }, refs: ['fao-rohu', 'fao-mrigal'], warnings: ['মান রুই ও মৃগেলের জন্য। অন্য প্রজাতিতে ব্যবহার করবেন না।'], meaning: 'নকশা চূড়ান্ত করার আগে মৎস্য প্রকৌশলীর সঙ্গে কথা বলুন।',
  run: v => ({ out: [o('একবারে ডিম, কম', v.inc * 7e5, 'টি', 0), o('একবারে ডিম, বেশি', v.inc * 8e5, 'টি', 0), o('ব্রুড, কম', v.breed * 3, 'কেজি'), o('ব্রুড, বেশি', v.breed * 5, 'কেজি'), o('মৌসুমে ডিম, বেশি', v.inc * 8e5 * v.batches, 'টি', 0)], steps: [`${bn(v.inc)} ঘনমিটার × ৭,০০,০০০–৮,০০,০০০`, `${bn(v.breed)} ঘনমিটার × ৩–৫ কেজি`] }) });

add('hatchery-water', 'hatchery', 'হ্যাচারির পানি ও পাম্প', 'দিনে কত পানি লাগবে, পাম্প কতক্ষণ চলবে', {
  inputs: [i('tank', 'সব ট্যাংকের মোট পানি', 'ঘনমিটার', POS), i('turn', 'দিনে কতবার বদলাবেন', 'বার', { max: 500 }), i('pump', 'পাম্পের ক্ষমতা', 'লিটার/মিনিট', POS), i('reserve', 'অতিরিক্ত মজুদ', '%', { max: 300 })],
  formula: 'দৈনিক পানি = আয়তন × বদলের সংখ্যা × (১ + মজুদ)', example: { tank: 30, turn: 2, pump: 300, reserve: 25 }, meaning: 'ওভারহেড ট্যাংক এমন রাখুন যাতে পাম্প নষ্ট হলেও ডিমের পানি চলে।', warnings: [EST],
  run: v => { const q = v.tank * v.turn * (1 + v.reserve / 100), h = q * 1000 / v.pump / 60; return { out: [o('দৈনিক পানি', q, 'ঘনমিটার'), o('পাম্প চলবে', h, 'ঘণ্টা/দিন')], steps: [`${bn(v.tank)} × ${bn(v.turn)} × (১ + ${bn(v.reserve)}%) = ${bn(q)} ঘনমিটার`], warn: h > 24 ? ['এই পাম্পে ২৪ ঘণ্টাতেও কুলাবে না।'] : [] }; } });

add('electricity', 'hatchery', 'বিদ্যুৎ খরচ', 'পাম্প, ব্লোয়ার ও এয়ারেটরের মাসিক খরচ', {
  inputs: [i('kw', 'মোট লোড', 'কিলোওয়াট', { ...POS, help: '১ হর্সপাওয়ার = ০.৭৪৬ কিলোওয়াট' }), i('hours', 'দিনে চলে', 'ঘণ্টা', { max: 24 }), i('days', 'মাসে দিন', 'দিন', { max: 31 }), i('rate', 'বিদ্যুতের দর', 'টাকা/ইউনিট')],
  formula: 'ইউনিট = কিলোওয়াট × ঘণ্টা × দিন', example: { kw: 2.2, hours: 12, days: 30, rate: 10 }, meaning: 'দর আপনার বিল থেকে নিন। উদাহরণের দর কল্পিত।',
  run: v => { const u = v.kw * v.hours * v.days; return { out: [o('ইউনিট', u, 'kWh'), o('খরচ', u * v.rate, 'টাকা', 0)], steps: [`${bn(v.kw)} × ${bn(v.hours)} × ${bn(v.days)} = ${bn(u)} ইউনিট`] }; } });

add('hatchery-invest', 'hatchery', 'হ্যাচারি বিনিয়োগ', 'নির্মাণ, যন্ত্রপাতি ও চলতি মূলধন', {
  inputs: [i('civil', 'নির্মাণ', 'টাকা'), i('equip', 'যন্ত্রপাতি', 'টাকা'), i('power', 'বিদ্যুৎ ও জেনারেটর', 'টাকা'), i('running', 'এক মৌসুমের চলতি খরচ', 'টাকা'), i('cont', 'অপ্রত্যাশিত খরচ', '%', P), i('income', 'এক মৌসুমের আনুমানিক আয়', 'টাকা', { optional: true })],
  formula: 'মোট = (সব খাতের যোগ) × (১ + অপ্রত্যাশিত)', example: { civil: 800000, equip: 300000, power: 200000, running: 400000, cont: 10, income: 900000 }, meaning: 'সব দাম স্থানীয় ঠিকাদার ও দোকান থেকে নিন। উদাহরণের সংখ্যা কল্পিত।', warnings: ['বাণিজ্যিক হ্যাচারি চালাতে মৎস্য অধিদপ্তরের নিবন্ধন লাগে।'],
  run: v => { const cap = (v.civil + v.equip + v.power) * (1 + v.cont / 100), net = (v.income ?? 0) - v.running; return { out: [o('স্থায়ী বিনিয়োগ', cap, 'টাকা', 0), o('মোট প্রয়োজন', cap + v.running, 'টাকা', 0), ...(v.income > 0 && net > 0 ? [o('বিনিয়োগ উঠতে মৌসুম', cap / net, 'মৌসুম', 1)] : [])], steps: [`(${bn(v.civil)} + ${bn(v.equip)} + ${bn(v.power)}) × (১ + ${bn(v.cont)}%) = ${bn(cap, 0)}`] }; } });

const proto = Object.fromEntries(PROTOCOLS.filter(p => p.calc).map(p => [p.id, p]));
export const PROTO_NAMES = { rui: 'রুই', catla: 'কাতলা', mrigal: 'মৃগেল', silver: 'সিলভার কার্প', shing: 'শিং', gulsha: 'গুলশা' };
const protoLabel = Object.fromEntries(Object.values(proto).map(p => [`${PROTO_NAMES[p.speciesId]}: ${p.agent}`, p.id]));
add('hormone', 'hatchery', 'হরমোন রেফারেন্স ডোজ', 'প্রকাশিত প্রোটোকলের গাণিতিক হিসাব', {
  risk: true, inputs: [pick('protocol', 'প্রকাশিত প্রোটোকল', Object.keys(protoLabel)), pick('sex', 'লিঙ্গ', ['স্ত্রী', 'পুরুষ']), i('kg', 'মাছের মোট ওজন', 'কেজি', POS), i('conc', 'দ্রবণের ঘনত্ব', 'mg/মিলি', { optional: true, help: 'শুধু পিটুইটারি (mg/kg) প্রোটোকলে লাগে' })],
  formula: 'পরিমাণ = ওজন × প্রকাশিত ডোজ; আয়তন = mg ÷ ঘনত্ব', example: { protocol: Object.keys(protoLabel)[0], sex: 'স্ত্রী', kg: 2, conc: 20 },
  refs: [...new Set(Object.values(proto).flatMap(p => p.refs))], warnings: [HORMONE_WARNING], meaning: 'তালিকায় নেই এমন প্রজাতির জন্য অ্যাপ কোনো ডোজ দেয় না।',
  run: v => {
    const p = proto[protoLabel[v.protocol]], doses = v.sex === 'স্ত্রী' ? p.female : p.male, out = [], steps = [];
    doses.forEach(([lo, hi], n) => {
      const name = doses.length > 1 ? `${bn(n + 1)}ম ইনজেকশন`.replace('২ম', '২য়') : 'একক ইনজেকশন';
      if (!hi) { steps.push(`${name}: এই লিঙ্গে দেওয়া হয় না`); return; }
      const mg = p.unit === 'mg/kg';
      out.push({ ...o(name, lo * v.kg, mg ? 'mg' : 'মিলি', 3), high: hi > lo ? hi * v.kg : undefined });
      if (mg && v.conc > 0) out.push({ ...o(`${name}, আয়তন`, lo * v.kg / v.conc, 'মিলি', 3), high: hi > lo ? hi * v.kg / v.conc : undefined });
      steps.push(`${name}: ${bn(v.kg)} কেজি × ${bn(lo)}${hi > lo ? `–${bn(hi)}` : ''} ${p.unit}`);
    });
    steps.push(`দুই ডোজের ব্যবধান: ${p.gap}`);
    return { out, steps, warn: p.conflict ? [`উৎসের মতভেদ: ${p.conflict}`] : [] };
  } });

add('formula', 'feed', 'খাদ্য ফর্মুলা', 'উপাদান মিশিয়ে আমিষ, শক্তি ও খরচ', {
  risk: true, inputs: [{ key: 'mix', label: 'উপাদান ও শতকরা হার', type: 'mix' }, i('batch', 'কত কেজি বানাবেন', 'কেজি', POS)],
  formula: 'আমিষ = Σ (হার × শুষ্ক পদার্থ × আমিষ)', example: { mix: [{ id: 'ricebran', pct: 45, price: 30 }, { id: 'mustardcake', pct: 45, price: 45 }, { id: 'maize', pct: 10, price: 35 }], batch: 100 }, refs: ['feedipedia', 'tacon'],
  warnings: ['ফলাফল শিক্ষামূলক অনুমান, অনুমোদিত বাণিজ্যিক খাদ্য নয়। ল্যাবে আমিষ, আর্দ্রতা ও আফলাটক্সিন পরীক্ষা করান।', 'হিসাবে অ্যামিনো অ্যাসিড, ভিটামিন, খনিজ ও হজমযোগ্যতা ধরা হয়নি।'], meaning: 'হার প্যাকেটজাত উপাদানের গড় মান থেকে। আপনার উপাদানের মান আলাদা হতে পারে।',
  run: v => {
    if (!v.mix?.length) throw new Error('অন্তত একটি উপাদান দিন');
    const m = F.mix(v.mix); if (Math.abs(m.pct - 100) > 0.01) throw new Error(`হারের যোগফল ১০০ হতে হবে। এখন ${bn(m.pct)}`);
    return { out: [o('আমিষ (খাওয়ানোর অবস্থায়)', m.protein, '%'), o('চর্বি', m.fat, '%'), o('আঁশ', m.fibre, '%'), o('মোট শক্তি', m.energy, 'MJ/কেজি'), o('শুষ্ক পদার্থ', m.dm, '%'), ...(m.cost ? [o('প্রতি কেজি খরচ', m.cost, 'টাকা'), o('ব্যাচের খরচ', m.cost * v.batch, 'টাকা', 0)] : [])], steps: v.mix.map(r => `${r.name}: ${bn(r.pct)}% = ${bn(r.pct / 100 * v.batch)} কেজি, আমিষ যোগ ${bn(r.pct / 100 * r.dm / 100 * r.cp)}%`), warn: [`সর্বভুক মাছের ন্যূনতম আমিষের সঙ্গে মোটামুটি তুলনা (Tacon ১৯৮৭, স্বচ্ছ পানির নিবিড় চাষ): ${PROTEIN_NEED.fish.map(([a, b]) => `${a} ${bn(b)}%, ${m.protein >= b ? 'পূরণ হয়েছে' : `${bn(b - m.protein, 1)} কম`}`).join('; ')}।`], extra: m };
  } });

add('protein', 'feed', 'আমিষ মেলানো (পিয়ারসন স্কয়ার)', 'দুই উপাদান কত ভাগে মেশাবেন', {
  inputs: [i('target', 'লক্ষ্য আমিষ', '%', P), i('low', 'কম আমিষের উপাদান', '%', P), i('high', 'বেশি আমিষের উপাদান', '%', P), i('batch', 'মোট খাদ্য', 'কেজি', POS)],
  formula: 'বেশি আমিষের ভাগ = (লক্ষ্য − কম) ÷ (বেশি − কম)', example: { target: 25, low: 13, high: 40, batch: 100 }, meaning: `নিবিড় ট্যাংকের ন্যূনতম আমিষ (Tacon 1987): ${PROTEIN_NEED.fish.map(([a, b]) => `${a} ${bn(b)}%`).join(', ')}। এগুলো সর্বভুক মাছের মান।`, refs: ['tacon'], warnings: ['তিনটি আমিষই একই ভিত্তিতে নিন: সব শুষ্ক, অথবা সব খাওয়ানোর অবস্থায়।'],
  run: v => { if (!(v.low < v.target && v.target < v.high)) throw new Error('লক্ষ্য আমিষ দুই উপাদানের মাঝামাঝি হতে হবে'); const s = F.pearson(v.target, v.low, v.high); return { out: [o('বেশি আমিষের উপাদান', s.high / 100 * v.batch, 'কেজি'), o('কম আমিষের উপাদান', s.low / 100 * v.batch, 'কেজি'), o('বেশি আমিষের ভাগ', s.high, '%')], steps: [`(${bn(v.target)} − ${bn(v.low)}) ÷ (${bn(v.high)} − ${bn(v.low)}) = ${bn(s.high)}%`] }; } });

add('feed-cost', 'feed', 'খাদ্য খরচ', '১ কেজি মাছ বাড়াতে খাদ্যে কত টাকা', {
  inputs: [i('kg', 'মোট খাদ্য', 'কেজি', POS), i('price', 'দাম', 'টাকা/কেজি', POS), i('gain', 'মাছের ওজন বৃদ্ধি', 'কেজি', POS)], formula: 'প্রতি কেজি মাছে খরচ = খাদ্য × দাম ÷ ওজন বৃদ্ধি', example: { kg: 900, price: 60, gain: 500 }, meaning: 'সস্তা খাদ্যে FCR খারাপ হলে মোট খরচ বাড়তে পারে।',
  run: v => ({ out: [o('মোট খাদ্য খরচ', v.kg * v.price, 'টাকা', 0), o('প্রতি কেজি মাছে', v.kg * v.price / v.gain, 'টাকা'), o('FCR', v.kg / v.gain)], steps: [`${bn(v.kg)} × ${bn(v.price)} ÷ ${bn(v.gain)}`] }) });

add('nh3', 'water', 'বিষাক্ত অ্যামোনিয়া (NH₃)', 'মোট অ্যামোনিয়া, pH ও তাপমাত্রা থেকে', {
  inputs: [i('tan', 'মোট অ্যামোনিয়া নাইট্রোজেন (TAN)', 'mg/L', { max: 200 }), i('ph', 'pH', '', { max: 14 }), i('temp', 'তাপমাত্রা', '°C', { max: 45 })],
  formula: 'NH₃ = TAN ÷ (১০^(pKa − pH) + ১)', example: { tan: 3, ph: 8.6, temp: 30 }, refs: ['srac463', 'fao428'], meaning: 'মিঠা পানির হিসাব। pH ১ বাড়লে বিষাক্ত অংশ প্রায় ১০ গুণ হয়। বিকালে pH সবচেয়ে বেশি থাকে, তখন মাপুন।', warnings: ['সীমা প্রজাতি অনুযায়ী আলাদা। ০.০৬ ও ০.৬ mg/L সীমা সাধারণ পুকুরের মাছের; গলদার জন্য FAO ০.৩ এর নিচে রাখতে বলে।', 'লোনা পানিতে এই সূত্র একটু বেশি দেখায়।'],
  run: v => { const f = F.nh3Fraction(v.ph, v.temp), x = v.tan * f; return { out: [o('NH₃', x, 'mg/L', 3), o('মোটের অংশ', f * 100, '%')], steps: [`বিষাক্ত অংশ = ${bn(f, 4)}`, `${bn(v.tan)} × ${bn(f, 4)} = ${bn(x, 3)} mg/L`], warn: [x >= 0.6 ? 'বিপজ্জনক: এই মাত্রায় কয়েক দিনে মাছ মারা যেতে পারে। জরুরি সাহায্যে অ্যামোনিয়া দেখুন।' : x >= 0.06 ? 'সতর্ক: দীর্ঘদিন থাকলে ফুলকা ও কিডনির ক্ষতি হয় এবং বৃদ্ধি কমে।' : 'এই মুহূর্তে সাধারণ মাছের দীর্ঘমেয়াদি ক্ষতির সীমার নিচে।'] }; } });

add('nitrite-salt', 'water', 'নাইট্রাইটে লবণ', 'ক্লোরাইড ও নাইট্রাইটের অনুপাত ঠিক করতে', {
  inputs: [area, depth, i('no2', 'নাইট্রাইট', 'mg/L', { max: 200 }), pick('as', 'কিট কোন হিসেবে মাপে', ['NO₂-N', 'NO₂']), i('cl', 'পানিতে ক্লোরাইড', 'mg/L', { help: 'টেস্ট কিটে মাপুন' }), i('ratio', 'লক্ষ্য অনুপাত', ':১', { min: 1, max: 50 })],
  formula: 'NO₂ = NO₂-N × ৩.২৯; ক্লোরাইড ঘাটতি = অনুপাত × NO₂ − বর্তমান ক্লোরাইড; লবণ = ঘাটতি ÷ ০.৬০৭ × পানি', example: { area: 33, depth: 1.5, no2: 4, as: 'NO₂', cl: 15, ratio: 10 }, refs: ['srac462'], meaning: 'কমপক্ষে ১০:১ অনুপাত ক্যাটফিশের (channel catfish) জন্য পরীক্ষিত।', warnings: ['অন্য প্রজাতিতে মৎস্য কর্মকর্তার পরামর্শ নিন।', 'লবণাক্ত পানি ধানখেত বা সবজিখেতে ছাড়বেন না।'],
  run: v => { const no2 = v.as === 'NO₂-N' ? v.no2 * 3.29 : v.no2, s = F.nitriteSalt(vol(v), no2, v.cl, v.ratio); return { out: [o('খাবার লবণ', s.saltKg, 'কেজি'), o('বাড়াতে হবে ক্লোরাইড', s.chloride, 'mg/L')], steps: [...(v.as === 'NO₂-N' ? [`NO₂ = ${bn(v.no2)} × ৩.২৯ = ${bn(no2)} mg/L`] : []), `${bn(v.ratio)} × ${bn(no2)} − ${bn(v.cl)} = ${bn(s.chloride)} mg/L`, `পানি ${bn(vol(v))} ঘনমিটার`], warn: s.chloride ? [] : ['বর্তমান ক্লোরাইড যথেষ্ট। লবণ লাগবে না।'] }; } });

add('exchange', 'water', 'পানি পরিবর্তন', 'কত পানি বদলালে মান কত হবে', {
  inputs: [area, depth, i('pct', 'কত শতাংশ বদলাবেন', '%', P), i('pump', 'পাম্পের ক্ষমতা', 'লিটার/মিনিট', POS), i('now', 'পুকুরে বর্তমান মান', 'mg/L', { optional: true }), i('new', 'নতুন পানিতে মান', 'mg/L', { optional: true })],
  formula: 'নতুন মান = পুরনো × (১ − অংশ) + নতুন পানির মান × অংশ', example: { area: 33, depth: 1.5, pct: 30, pump: 600, now: 2, new: 0 }, refs: ['csisa'], meaning: 'pH ও অক্সিজেন এই সূত্রে মেলে না। WorldFish ম্যানুয়ালে অ্যামোনিয়ায় ৩০–৫০% বদলের কথা আছে।', warnings: ['নতুন পানি আগে পরীক্ষা করুন। রোগাক্রান্ত পুকুরের পানি খাল বা পাশের পুকুরে ছাড়বেন না।'],
  run: v => { const q = vol(v) * v.pct / 100, f = v.pct / 100; return { out: [o('বদলাতে হবে', q, 'ঘনমিটার'), o('পাম্প চলবে', q * 1000 / v.pump / 60, 'ঘণ্টা', 1), ...(v.now !== undefined ? [o('বদলের পরে মান', v.now * (1 - f) + (v.new ?? 0) * f, 'mg/L')] : [])], steps: [`${bn(vol(v))} × ${bn(v.pct)}% = ${bn(q)} ঘনমিটার`] }; } });

add('aeration', 'water', 'এয়ারেটরের ক্ষমতা', 'কত হর্সপাওয়ার লাগতে পারে', {
  inputs: [pick('system', 'চাষের ধরন', ['সাধারণ মাছের পুকুর, জরুরি বায়ু', 'মাছের পুকুর, নিয়মিত রাতের বায়ু', 'বায়োফ্লক চিংড়ি পুকুর', 'নিবিড় বায়োফ্লক তেলাপিয়া']), area],
  formula: 'হর্সপাওয়ার = আয়তন × প্রকাশিত হার', example: { system: 'মাছের পুকুর, নিয়মিত রাতের বায়ু', area: 100 }, refs: ['srac3700', 'srac4503'], meaning: 'মাছের পুকুরের হার আমেরিকার ক্যাটফিশ চাষ থেকে। ১–২ hp/একর এয়ারেটর পুরো পুকুর নয়, কাছের অংশে আশ্রয় তৈরি করে।', warnings: [EST, 'বৈদ্যুতিক এয়ারেটরে আর্থিং ও সার্কিট ব্রেকার লাগান।'],
  run: v => { const [lo, hi, per] = { 'সাধারণ মাছের পুকুর, জরুরি বায়ু': [0.5, 1, 'একর'], 'মাছের পুকুর, নিয়মিত রাতের বায়ু': [2, 3, 'একর'], 'বায়োফ্লক চিংড়ি পুকুর': [25, 35, 'হেক্টর'], 'নিবিড় বায়োফ্লক তেলাপিয়া': [100, 150, 'হেক্টর'] }[v.system], a = convert('area', v.area, 'শতাংশ', per); return { out: [o('কম', a * lo, 'hp'), o('বেশি', a * hi, 'hp')], steps: [`${bn(a, 3)} ${per} × ${bn(lo)}–${bn(hi)} hp/${per}`] }; } });

add('probiotic', 'water', 'প্রোবায়োটিক ব্যাচ হিসাব', 'লেবেলের মাত্রা থেকে মোট পরিমাণ', {
  inputs: [area, i('label', 'লেবেলের মাত্রা', 'গ্রাম বা মিলি/শতাংশ', { ...POS, help: 'প্যাকেটে যা লেখা আছে তা-ই দিন' }), i('times', 'মাসে কতবার', 'বার', { min: 1, max: 31 }), i('price', 'দাম', 'টাকা/গ্রাম বা মিলি', { optional: true })],
  formula: 'পরিমাণ = আয়তন × লেবেলের মাত্রা', example: { area: 33, label: 5, times: 2 }, refs: ['probiotic-2018'], meaning: 'অ্যাপ নিজে কোনো মাত্রা দেয় না। পুকুরে প্রোবায়োটিকের সুফলের স্বাধীন প্রমাণ সীমিত।', warnings: ['মেয়াদ, স্ট্রেইনের নাম ও সংরক্ষণ দেখে কিনুন।'],
  run: v => { const q = v.area * v.label; return { out: [o('একবারে', q, 'গ্রাম বা মিলি'), o('মাসে', q * v.times, 'গ্রাম বা মিলি'), ...(v.price > 0 ? [o('মাসের খরচ', q * v.times * v.price, 'টাকা')] : [])], steps: [`${bn(v.area)} × ${bn(v.label)} = ${bn(q)}`] }; } });

add('cn', 'modern', 'বায়োফ্লক C:N অনুপাত', 'খাদ্যের সঙ্গে কত কার্বন উৎস দেবেন', {
  inputs: [i('feed', 'দৈনিক খাদ্য', 'কেজি', POS), i('protein', 'খাদ্যের আমিষ', '%', { min: 1, max: 70 }), i('target', 'লক্ষ্য C:N', ':১', { min: 5, max: 30 }), i('source', 'কার্বন উৎসে কার্বন', '%', { min: 1, max: 100, help: 'চিনি প্রায় ৪২%। চিটাগুড়ের লেবেল দেখুন।' })],
  formula: 'উৎস = (লক্ষ্য − খাদ্যের C:N) × খাদ্যের নাইট্রোজেন ÷ উৎসের কার্বন', example: { feed: 10, protein: 32, target: 15, source: 42 }, refs: ['srac4503'], meaning: 'খাদ্যে ৫০% কার্বন ও আমিষে ১৬% নাইট্রোজেন ধরা হয়েছে। SRAC ১২–১৫:১ লক্ষ্য এবং প্রতি কেজি খাদ্যে ০.৫–১ কেজি কার্বোহাইড্রেট বলে।', warnings: ['কার্বন দিলে অক্সিজেন দ্রুত কমে। বায়ু সরবরাহ নিশ্চিত না হলে দেবেন না।'],
  run: v => { const r = F.bioflocCarbon(v.feed, v.protein, v.target, v.source); return { out: [o('কার্বন উৎস', r.source, 'কেজি/দিন'), o('খাদ্যের নিজের C:N', r.feedCN, ':১'), o('নাইট্রোজেন', r.nitrogen, 'কেজি', 3)], steps: [`নাইট্রোজেন = ${bn(v.feed)} × ${bn(v.protein)}% × ০.১৬ = ${bn(r.nitrogen, 3)} কেজি`, `(${bn(v.target)} − ${bn(r.feedCN)}) × ${bn(r.nitrogen, 3)} ÷ ${bn(v.source)}%`] }; } });

add('plankton', 'feed', 'প্লাংকটন কালচার', 'শুরুর বীজ ও দৈনিক আহরণ', {
  inputs: [pick('org', 'জীব', ['Daphnia', 'Rotifer (সামুদ্রিক)']), i('litre', 'কালচারের পানি', 'লিটার', POS), i('now', 'এখনকার ঘনত্ব', 'টি/মিলি', { optional: true, help: 'আহরণ হিসাবের জন্য' })],
  formula: 'বীজ = আয়তন × প্রকাশিত শুরুর ঘনত্ব', example: { org: 'Daphnia', litre: 500, now: 0.5 }, refs: ['livefood', 'fao-live-1988'], meaning: 'Moina এর শুরুর ঘনত্ব FAO ম্যানুয়ালে দেওয়া নেই, তাই তালিকায় রাখা হয়নি।', warnings: ['পচা বা দূষিত পুকুরের পানি দিয়ে কালচার করবেন না।'],
  run: v => { const [lo, hi, cut] = v.org === 'Daphnia' ? [20, 100, 30] : [50000, 150000, 30]; return { out: [o('বীজ, কম', v.litre * lo, 'টি', 0), o('বীজ, বেশি', v.litre * hi, 'টি', 0), ...(v.now > 0 ? [o('মোট জীব', v.now * v.litre * 1000, 'টি', 0), o('একবারে সর্বোচ্চ আহরণ', v.now * v.litre * 10 * cut, 'টি', 0)] : [])], steps: [`${bn(v.litre)} লিটার × ${bn(lo)}–${bn(hi)} টি/লিটার`, `একবারে সর্বোচ্চ ${bn(cut)}% তোলা যায়`] }; } });

const shrimpSp = pick('sp', 'প্রজাতি ও পদ্ধতি', ['গলদা, সম্প্রসারিত', 'গলদা, আধা-নিবিড়', 'বাগদা, সম্প্রসারিত', 'বাগদা, আধা-নিবিড়', 'বাগদা, নিবিড়']);
add('shrimp-stock', 'shrimp', 'চিংড়ির পিএল মজুদ', 'প্রজাতি ও পদ্ধতি অনুযায়ী', {
  inputs: [shrimpSp, area], formula: 'পিএল = আয়তন (বর্গমিটার) × প্রতি বর্গমিটারের ঘনত্ব', example: { sp: 'গলদা, সম্প্রসারিত', area: 100 }, refs: ['fao-golda', 'fao-bagda'], meaning: 'FAO এর আন্তর্জাতিক পরিসর। বায়ু সঞ্চালন ছাড়া নিচের মান দিয়ে শুরু করুন।', warnings: ['পিএল পিসিআর পরীক্ষায় WSSV মুক্ত কি না দেখে কিনুন।'],
  run: v => { const [lo, hi] = { 'গলদা, সম্প্রসারিত': [1, 4], 'গলদা, আধা-নিবিড়': [4, 20], 'বাগদা, সম্প্রসারিত': [0, 2], 'বাগদা, আধা-নিবিড়': [5, 20], 'বাগদা, নিবিড়': [20, 60] }[v.sp], m = v.area * DEC_M2; return { out: [...(lo ? [o('পিএল, কম', m * lo, 'টি', 0)] : []), o(lo ? 'পিএল, বেশি' : 'পিএল, সর্বোচ্চ', m * hi, 'টি', 0)], steps: [`${bn(m)} বর্গমিটার × ${lo ? `${bn(lo)}–` : 'সর্বোচ্চ '}${bn(hi)} টি`] }; } });

add('shrimp-feed', 'shrimp', 'চিংড়ির খাদ্য', 'বাগদার সারণি বা গলদার জন্য নিজের হার', {
  inputs: [pick('sp', 'প্রজাতি', ['বাগদা', 'গলদা']), ...bioIn, i('rate', 'খাদ্যের হার', '% দৈনিক', { optional: true, max: 100, help: 'গলদায় দিতেই হবে' })], formula: 'খাদ্য = বায়োমাস × দৈনিক হার', example: { sp: 'বাগদা', count: 20000, survival: 80, weight: 8 }, refs: ['fao-feed', 'fao428'], meaning: 'গলদায় কিশোর অবস্থায় প্রায় ২০–১০% থেকে আহরণের সময় প্রায় ২% এ নামে (FAO 428)। মাঝের ধাপ উৎসে নেই, তাই হার আপনাকে দিতে হয়।', warnings: ['খাদ্য ট্রে দেখুন: খাবার পড়ে থাকলে কমান, দ্রুত শেষ হলে বাড়ান।', 'মাছের হার চিংড়িতে ব্যবহার করবেন না।'],
  run: v => { const b = F.biomass(v.count, v.survival, v.weight); let r = v.rate > 0 ? [v.rate, v.rate] : null; if (!r) { const h = v.sp === 'বাগদা' && feedRate('bagda', v.weight); if (!h) throw new Error('এই প্রজাতি বা ওজনের যাচাই করা সারণি নেই। খাদ্যের হার লিখুন।'); r = h.row.slice(2); } return { out: [o('দৈনিক, কম', b * r[0] / 100, 'কেজি'), o('দৈনিক, বেশি', b * r[1] / 100, 'কেজি'), o('বায়োমাস', b, 'কেজি')], steps: [`${bn(b)} কেজি × ${bn(r[0])}–${bn(r[1])}%`] }; } });

add('shrimp-growth', 'shrimp', 'চিংড়ির বৃদ্ধি', 'সাপ্তাহিক বৃদ্ধি ও SGR', { ...growth, formula: 'সাপ্তাহিক বৃদ্ধি = (শেষ − শুরু) ÷ দিন × ৭', example: { w1: 5, w2: 12, days: 35 }, meaning: 'আহরণের আকার বাগদায় ৩০–৩৫ গ্রাম (আধা-নিবিড় ও নিবিড় চাষ, FAO)। খোলস বদলের সময় ওজন কম দেখাতে পারে।', refs: ['fao-bagda', 'definition'] });

add('harvest', 'business', 'আহরণের পূর্বাভাস', 'কবে কত কেজি মাছ পাবেন', {
  inputs: [...bioIn, i('gain', 'দৈনিক গড় বৃদ্ধি', 'গ্রাম/দিন', { ...POS, help: 'নিজের নমুনা ওজন থেকে' }), i('target', 'লক্ষ্য ওজন', 'গ্রাম', POS), i('price', 'বাজার দর', 'টাকা/কেজি', { optional: true })], formula: 'দিন = (লক্ষ্য − বর্তমান) ÷ দৈনিক বৃদ্ধি', example: { count: 1000, survival: 85, weight: 300, gain: 3, target: 600, price: 250 }, warnings: [EST, 'শীতে বৃদ্ধি অনেক কমে যায়।'], meaning: 'বেঁচে থাকার হার শেষ পর্যন্ত একই থাকবে ধরা হয়েছে।',
  run: v => { if (v.target < v.weight) throw new Error('লক্ষ্য ওজন বর্তমান ওজনের চেয়ে বেশি হতে হবে'); const days = Math.ceil((v.target - v.weight) / v.gain), kg = F.biomass(v.count, v.survival, v.target); return { out: [o('আর দিন লাগবে', days, 'দিন', 0), o('আহরণ', kg, 'কেজি'), ...(v.price > 0 ? [o('বিক্রি', kg * v.price, 'টাকা', 0)] : [])], steps: [`(${bn(v.target)} − ${bn(v.weight)}) ÷ ${bn(v.gain)} = ${bn(days)} দিন`] }; } });

const COST = [['prep', 'পুকুর প্রস্তুতি'], ['rent', 'পুকুর ভাড়া'], ['fry', 'পোনা'], ['feed', 'খাদ্য'], ['labour', 'শ্রমিক'], ['power', 'বিদ্যুৎ'], ['fuel', 'জ্বালানি'], ['water', 'পানি'], ['lime', 'চুন'], ['fert', 'সার'], ['med', 'ওষুধ'], ['pro', 'প্রোবায়োটিক'], ['transport', 'পরিবহন'], ['harvestCost', 'আহরণ'], ['market', 'বাজারজাত']];
add('profit', 'business', 'খামারের লাভ-ক্ষতি', 'এক চক্রের বিনিয়োগ, লাভ, ROI ও ব্রেক-ইভেন', {
  inputs: [i('kg', 'মোট উৎপাদন', 'কেজি', POS), i('price', 'বিক্রির দর', 'টাকা/কেজি', POS), ...COST.map(([k, l]) => i(k, l, 'টাকা', { optional: true })), i('dig', 'পুকুর খনন (এই চক্রের অংশ)', 'টাকা', { optional: true }), i('equip', 'যন্ত্রপাতি (এই চক্রের অংশ)', 'টাকা', { optional: true }), i('lost', 'মরে বা নষ্ট হওয়া মাছ', 'কেজি', { optional: true })],
  formula: 'নিট লাভ = বিক্রি − মোট খরচ; ব্রেক-ইভেন দর = মোট খরচ ÷ কেজি', example: { kg: 600, price: 220, rent: 10000, fry: 12000, feed: 54000, labour: 10000, lime: 1000, equip: 3000 }, meaning: 'উদাহরণের টাকা কল্পিত। নিজের খরচ লিখুন। কয়েক বছরের সম্পদের খরচ চক্রের সংখ্যা দিয়ে ভাগ করে দিন।',
  run: v => { const op = COST.reduce((x, [k]) => x + (v[k] ?? 0), 0), cap = (v.dig ?? 0) + (v.equip ?? 0), rev = v.kg * v.price, p = F.profit(rev, op, cap, v.kg); return { out: [o('নিট লাভ', p.net, 'টাকা', 0), o('বিক্রি', rev, 'টাকা', 0), o('মোট খরচ', p.total, 'টাকা', 0), o('চলতি খরচ', op, 'টাকা', 0), o('মোট লাভ (স্থায়ী খরচ বাদে)', p.gross, 'টাকা', 0), o('লাভের হার', p.margin, '%'), o('ROI', p.roi, '%'), o('প্রতি কেজি খরচ (ব্রেক-ইভেন দর)', p.costKg, 'টাকা'), ...(v.lost > 0 ? [o('নষ্ট মাছের মূল্য', v.lost * v.price, 'টাকা', 0)] : [])], steps: [`বিক্রি = ${bn(v.kg)} × ${bn(v.price)} = ${bn(rev, 0)}`, `নিট লাভ = ${bn(rev, 0)} − ${bn(p.total, 0)} = ${bn(p.net, 0)}`], warn: p.net < 0 ? ['এই হিসাবে লোকসান হচ্ছে। ব্রেক-ইভেন দরের নিচে বিক্রি করলে টাকা উঠবে না।'] : [] }; } });

export const CALCS = list;
export const CALC = Object.fromEntries(list.map(c => [c.id, c]));
export const CALC_GROUPS = { pond: 'পুকুর', stock: 'মজুদ ও বৃদ্ধি', feed: 'খাদ্য', hatchery: 'হ্যাচারি', water: 'পানি', shrimp: 'চিংড়ি', modern: 'বায়োফ্লক', business: 'ব্যবসা' };

/** Checks inputs, then runs a calculator. Throws an Error with .fields when input is invalid. */
export function runCalc(id, v) {
  const c = CALC[id], fields = {};
  for (const x of c.inputs) {
    const q = v[x.key];
    if (x.type === 'number') {
      if (q === undefined) { if (!x.optional) fields[x.key] = 'এই ঘর পূরণ করুন'; }
      else if (!Number.isFinite(q)) fields[x.key] = 'সঠিক সংখ্যা লিখুন';
      else if (q < x.min) fields[x.key] = x.min <= 0.000001 ? (x.min ? 'শূন্যের বেশি হতে হবে' : 'শূন্যের কম হতে পারে না') : `কমপক্ষে ${bn(x.min)}`;
      else if (x.max !== undefined && q > x.max) fields[x.key] = `সর্বোচ্চ ${bn(x.max)}`;
    } else if (x.type === 'select' && !x.options.includes(q)) fields[x.key] = 'বেছে নিন';
  }
  if (Object.keys(fields).length) throw Object.assign(new Error('লাল চিহ্নিত ঘরগুলো ঠিক করুন'), { fields });
  const r = c.run(v);
  return { ...r, warn: r.warn ?? [] };
}
