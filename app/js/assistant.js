// Offline Bengali assistant. It only rearranges stored, referenced content and runs the app's own calculators.
// It never writes new facts. When nothing matches well enough it says so.
import { search, words, LESSON, norm, KIND } from './library.js';
import { EMERGENCIES } from '../data/emergency.js';
import { LIVE_FOODS } from '../data/livefood.js';
import { SPECIES } from '../data/species.js';
import { HATCHERY_EQUIPMENT } from '../data/lessons-2.js';
import { NOT_VERIFIED } from '../data/safety.js';
import { feedRate } from '../data/feed.js';
import { runCalc, bn, convert } from './calc.js';

export const SECTIONS = [['what', 'সমস্যার সহজ ব্যাখ্যা'], ['causes', 'সম্ভাব্য কারণ'], ['test', 'কোন পরীক্ষা করবেন'], ['now', 'এখন কী করবেন'], ['dont', 'কী করবেন না'], ['prevent', 'দীর্ঘমেয়াদি প্রতিরোধ'], ['expert', 'কখন বিশেষজ্ঞ ডাকবেন']];
const EXPERT = 'কারণ না বুঝলে, মৃত্যু চললে বা কোনো রাসায়নিক দেওয়ার আগে উপজেলা মৎস্য কর্মকর্তার সঙ্গে কথা বলুন।';
const arr = v => (Array.isArray(v) ? v : v ? [v] : []);

const from = {
  emergency: x => ({ what: [`${x.title}। লক্ষণ: ${x.signs.join('; ')}।`], causes: x.causes, test: x.test, now: x.now, dont: x.dont, prevent: x.prevent, expert: [x.expert], refs: x.refs }),
  lesson: x => ({ what: [x.what, x.why], causes: x.trouble, test: [`কাজ হয়েছে বুঝবেন: ${x.ok}`], now: [...x.how, `পরিমাণ: ${x.much}`], dont: x.avoid, prevent: x.risk.map(r => `ঝুঁকি মাথায় রাখুন: ${r}`), expert: [EXPERT], refs: x.refs }),
  water: x => ({ what: [x.what, x.why], causes: x.causes, test: [`যন্ত্র: ${x.gear}`, x.sample], now: x.now, dont: ['এক প্রজাতির সীমা অন্য প্রজাতিতে ব্যবহার করবেন না।'], prevent: x.prevent, expert: [EXPERT], refs: x.refs }),
  disease: x => ({ what: [`${x.title}: ${x.look.join('; ')}। এটি প্রাথমিক তথ্য, রোগ নির্ণয় নয়।`], causes: [x.cause, `একই রকম দেখায়: ${x.differ}`], test: x.test, now: [x.treat, 'আক্রান্ত ও মরা মাছ আলাদা করুন।', 'পানির মান মাপুন।'], dont: ['রোগ নিশ্চিত না করে ওষুধ দেবেন না।'], prevent: x.prevent, expert: [x.expert], refs: x.refs }),
  livefood: x => ({ what: [`${x.what} ${x.why}`, `পানি: ${x.water}। যা লাগে: ${x.needs}।`], causes: x.trouble, test: x.check, now: [...x.how, `বীজ: ${x.inoc}`, `আহরণ: ${x.harvest}`], dont: ['দূষিত পুকুরের পানি বা কাঁচা বর্জ্য দিয়ে কালচার করবেন না।', `কালচার ফেলে দিন যদি দেখেন: ${x.bad}`], prevent: [`তথ্যের সীমা: ${x.gap}`], expert: ['স্টার্টার ও মাধ্যমের জন্য হ্যাচারি বা মৎস্য গবেষণা কেন্দ্রের সঙ্গে কথা বলুন।'], refs: x.refs }),
  species: x => ({ what: [`${x.bn} (${x.sci})। অবস্থা: ${x.status}।`, x.note].filter(Boolean), causes: [x.feedHabit && `খাদ্যাভ্যাস: ${x.feedHabit}`, x.diseases && `সাধারণ রোগ: ${x.diseases}`].filter(Boolean), test: [x.temp && `তাপমাত্রা: ${x.temp}`, x.ph && `pH: ${x.ph}`, x.sal && `লবণাক্ততা: ${x.sal}`].filter(Boolean), now: [x.stock && `মজুদ: ${x.stock}`, x.feeding && `খাদ্য: ${x.feeding}`, x.growth && `বৃদ্ধি: ${x.growth}`].filter(Boolean), dont: [x.banned ? 'এই মাছ চাষ, বিক্রি বা মজুদ করা নিষিদ্ধ।' : 'অন্য প্রজাতির খাদ্য বা হরমোনের মাত্রা এতে ব্যবহার করবেন না।'], prevent: [], expert: [EXPERT], refs: x.refs }),
  chemical: x => ({ what: [`${x.name}: ${x.why}`], causes: [], test: ['লেবেলে নিবন্ধন নম্বর, উপাদান, মেয়াদ ও withdrawal দেখুন।'], now: [x.status === 'banned' ? 'ব্যবহার করবেন না।' : NOT_VERIFIED], dont: ['আন্দাজে মাত্রা ঠিক করবেন না।'], prevent: ['রোগের কারণ দূর করাই প্রথম কাজ।'], expert: [EXPERT], refs: x.refs }),
  calc: x => ({ what: [`${x.title}: ${x.use}।`, x.meaning], causes: [], test: [`সূত্র: ${x.formula}`], now: ['নিচের লিংকে গিয়ে আপনার সংখ্যা বসান।'], dont: x.warnings, prevent: [], expert: [EXPERT], refs: x.refs }),
};

const emergency = id => ({ ...from.emergency(EMERGENCIES.find(x => x.id === id)), title: EMERGENCIES.find(x => x.id === id).title, links: [`emergency/${id}`] });
const lesson = (id, extra = []) => ({ ...from.lesson(LESSON[id]), title: LESSON[id].title, links: [`lesson/${id}`, ...extra] });

/** Reads "এক একর", "৩৩ শতাংশ", "2 বিঘা" and returns decimals (শতাংশ). */
export function readArea(q) {
  const NUM = { 'এক': 1, 'দুই': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5, 'দশ': 10, 'আধা': 0.5, 'অর্ধেক': 0.5 }, unit = { 'একর': 'একর', 'শতাংশ': 'শতাংশ', 'শতক': 'শতাংশ', 'বিঘা': 'বিঘা (৩৩ শতাংশ)', 'হেক্টর': 'হেক্টর', acre: 'একর', decimal: 'শতাংশ' };
  const m = norm(q).match(/(\d+(?:\.\d+)?|এক|দুই|তিন|চার|পাঁচ|দশ|আধা|অর্ধেক)\s*(একর|শতাংশ|শতক|বিঘা|হেক্টর|acre|decimal)/);
  return m ? convert('area', NUM[m[1]] ?? Number(m[1]), unit[m[2]], 'শতাংশ') : null;
}

function stocking(q) {
  const area = readArea(q) ?? 33, r = runCalc('stocking', { area, model: 'কার্প মিশ্র: মডেল ১' });
  const a = lesson('a08', ['calc/stocking']);
  return { ...a, title: 'কত পোনা ছাড়বেন', what: [`${bn(area)} শতাংশে কার্প মিশ্র চাষে মোট ${bn(r.out[0].value, 0)}–${bn(r.out[1].value, 0)}টি পোনা (WorldFish মডেল ১)।`, 'সংখ্যাটি শুধু কার্প মিশ্র চাষের, যেখানে সারা বছর পানি থাকে। অন্য প্রজাতিতে ঘনত্ব আলাদা।'], now: r.steps, causes: ['গভীরতা, পানির মান, বায়ু সঞ্চালন ও পোনার আকারে সংখ্যা বদলায়।'], test: ['পুকুরের আয়তন ও গভীরতা মাপুন।', 'পোনা ছাড়ার আগে অক্সিজেন ও pH মাপুন।'] };
}

function feeding(q) {
  const s = SPECIES.find(x => named(q, x)), base = lesson('p04', ['calc/feed-day']);
  if (!s) return base;
  const table = [5, 30, 100, 300].map(g => feedRate(s.id, g)?.table).find(Boolean);
  if (!table) return { ...base, title: `${s.bn}: খাদ্যের হিসাব`, what: [`${s.bn} মাছের যাচাই করা খাদ্য সারণি এই অ্যাপে নেই। অন্য মাছের হার ব্যবহার করবেন না।`, 'প্যাকেটের নির্দেশ বা মৎস্য কর্মকর্তার দেওয়া হার নিন।'], now: ['মাছের মোট ওজন বের করুন: জীবিত মাছ × গড় ওজন।', 'মোট ওজনকে প্যাকেটের শতকরা হার দিয়ে গুণ করে ১০০ দিয়ে ভাগ করুন।', 'ক্যালকুলেটরে নিজের হার লিখুন।'], refs: s.refs };
  const grams = table.shrimp ? 10 : 100, kind = table.shrimp ? 'চিংড়ি' : 'মাছ';
  const eg = table.shrimp ? runCalc('shrimp-feed', { sp: 'বাগদা', count: 1000, survival: 90, weight: grams }) : runCalc('feed-day', { table: table.label, count: 1000, survival: 90, weight: grams });
  const kg = table.shrimp ? `${bn(eg.out[0].value)}–${bn(eg.out[1].value)}` : bn(eg.out[0].value);
  return { ...base, title: `${s.bn}: খাদ্যের হিসাব`, what: [`খাদ্য = জীবিত ${kind} × গড় ওজন × দৈনিক হার।`, `উদাহরণ: ১,০০০টি ${kind}, ৯০% জীবিত, গড় ${bn(grams)} গ্রাম হলে দিনে প্রায় ${kg} কেজি।`], now: ['মাসে একবার নমুনা ওজন নিন।', ...table.rows.map(r => `${r[4] ?? `${bn(r[0])}–${bn(r[1])}`} গ্রাম: দেহের ওজনের ${bn(r[2])}${r[3] > r[2] ? `–${bn(r[3])}` : ''}% দৈনিক`), `সময়: ${table.meals}`, table.note], refs: table.refs, links: [`calc/${table.shrimp ? 'shrimp-feed' : 'feed-day'}`, `species/${s.id}`] };
}

function notEating() {
  const g = emergency('low-oxygen');
  return { title: 'মাছ খাবার খাচ্ছে না', what: ['মাছ খাওয়া বন্ধ করলে সাধারণত আগে পানিতে সমস্যা থাকে, পরে রোগ বা খাদ্যের দোষ।'], causes: ['অক্সিজেন কম', 'অ্যামোনিয়া বা নাইট্রাইট বেশি', 'পানি বেশি ঠান্ডা বা গরম', 'রোগ বা পরজীবী', 'খাদ্য বাসি, ছত্রাক ধরা বা দানা বড়', 'আগের দিন বেশি খাদ্য দেওয়া'], test: ['ভোরে অক্সিজেন', 'pH, তাপমাত্রা ও অ্যামোনিয়া একসঙ্গে', 'নাইট্রাইট', '৫–১০টি মাছের ফুলকা ও গা দেখা'], now: ['আজ খাদ্য বন্ধ বা অর্ধেক করুন।', 'এয়ারেটর বা পাম্প চালান।', 'উপরের পরীক্ষাগুলো করুন।', 'খাদ্যের গন্ধ, দলা ও মেয়াদ দেখুন।', 'মান ঠিক হলে অল্প খাদ্য দিয়ে শুরু করুন।'], dont: ['পড়ে থাকা খাদ্যের ওপর আরও খাদ্য দেবেন না।', 'কারণ না জেনে ওষুধ দেবেন না।'], prevent: ['খাদ্য ট্রে ব্যবহার করুন।', 'নিয়মিত পানি মাপুন।', 'খাদ্য শুকনা জায়গায় রাখুন।'], expert: g.expert, refs: ['csisa', 'fao-water', 'srac463', 'srac462'], links: ['emergency/low-oxygen', 'water', 'screen'] };
}

function eggsToFry() {
  const a = lesson('i01', ['protocols', 'lesson/h01', 'lesson/i08', 'lesson/i09', 'lesson/h06']);
  return { ...a, title: 'ডিম থেকে পোনা: কী কী লাগবে', now: [...HATCHERY_EQUIPMENT.map(([k, v]) => `${k}: ${v}`), ...LESSON.i01.how], test: ['পানির তাপমাত্রা, অক্সিজেন ও pH', 'নিষেকের হার ও ফোটার হার প্রতি ব্যাচে'], expert: ['হরমোন ইনজেকশন শুধু প্রশিক্ষিত টেকনিশিয়ান বা মৎস্য বিশেষজ্ঞের তত্ত্বাবধানে। বাণিজ্যিক হ্যাচারির নিবন্ধন লাগে।'], refs: [...new Set([...LESSON.i01.refs, ...LESSON.h01.refs])] };
}

function medicine(q) {
  const hits = search(q, 3, ['chemical']);
  return { title: 'ওষুধ ও রাসায়নিক', what: ['এই অ্যাপ কোনো ওষুধের মাত্রা দেয় না, কারণ সরকারি অনুমোদিত তালিকা যাচাই করা যায়নি।', NOT_VERIFIED], causes: ['বেশির ভাগ রোগের পেছনে থাকে খারাপ পানি, ভিড় ও আঘাত।'], test: ['ল্যাবে রোগ নিশ্চিত করা', 'অ্যান্টিবায়োটিকের আগে সেনসিটিভিটি পরীক্ষা'], now: ['পানি মাপুন ও ঠিক করুন।', 'রোগা ও মরা মাছ সরান।', 'নমুনাসহ মৎস্য অফিসে যান।', ...hits.map(h => `${h.item.name}: ${h.item.why}`)], dont: ['খাদ্যে অ্যান্টিবায়োটিক বা হরমোন মেশাবেন না; এটি নিষিদ্ধ।', 'কৃষি কীটনাশক পুকুরে দেবেন না।', 'withdrawal শেষ হওয়ার আগে মাছ বিক্রি করবেন না।'], prevent: ['ঘনত্ব, খাদ্য ও পানির মান ঠিক রাখুন।'], expert: [EXPERT], refs: ['bd-antibiotic', 'bd-residue', 'msd-bact'], links: ['safety', 'screen'] };
}

function hormone() {
  return { ...lesson('i06', ['protocols', 'calc/hormone']), title: 'হরমোনের মাত্রা', now: ['প্রজাতিভিত্তিক প্রোটোকল পাতায় প্রকাশিত মাত্রা ও উৎস দেখুন।', 'বিশেষজ্ঞকে দিয়ে মাত্রা ঠিক করান।', 'লট নম্বর ও ফল লিখে রাখুন।'] };
}

function salinity() {
  const a = lesson('s03', ['water/sal', 'species/golda']);
  return { ...a, title: 'গলদার লবণাক্ততা', causes: ['ভারী বৃষ্টিতে ওপরে মিঠা পানি জমে।', 'শুকনা মৌসুমে বাষ্প হয়ে লবণ বাড়ে।', 'জোয়ারের লোনা পানি ঢোকে।'], test: ['রিফ্রাক্টোমিটারে ওপর ও তলার পানি আলাদা মাপুন।'] };
}

// Checked in order. Each word list must be fully present (as word starts).
const GENERIC = words('থাই দেশি নাইল মাছ চিংড়ি কার্প');
function named(q, s) {
  const w = words(q), name = words(s.bn.replace(/\(.*\)/, '')), own = name.filter(n => !GENERIC.includes(n));
  return (own.length ? own : name).every(n => w.some(x => x.startsWith(n)));
}
const TOPICS = [
  [['হরমোন'], hormone], [['পিটুইটারি'], hormone], [['ওষুধ'], medicine], [['ঔষধ'], medicine], [['অ্যান্টিবায়োটিক'], medicine], [['কীটনাশক'], medicine], [['ডোজ'], medicine],
  [['মরে|মারা|মরছে|মৃত্যু', 'মাছ|চিংড়ি|সব'], () => emergency('sudden-death')],
  [['খাচ্ছে|খায়|খাচ্ছেনা', 'না|কম', 'খাবার|খাদ্য|মাছ'], notEating],
  [['উপর|ওপর|ভেসে|ভাসছে|খাবি', 'মাছ'], () => emergency('low-oxygen')],
  [['গলদা', 'লবণ'], salinity],
  [['moina|ময়না'], () => ({ ...from.livefood(LIVE_FOODS.find(x => x.id === 'moina')), title: 'Moina উৎপাদন', links: ['livefood/moina'] })],
  [['কত', 'পোনা'], stocking], [['পোনা', 'ছাড়ব|ছাড়বো|মজুদ|ঘনত্ব'], stocking],
  [['ডিম', 'পোনা|ফোটা|রেণু'], eggsToFry],
  [['সবুজ', 'পানি'], () => emergency('bloom')],
  [['বৃদ্ধি|বাড়ছে|বাড়ে', 'কম|কমে|না|ধীর', 'মাছ|চিংড়ি|কারণ'], () => lesson('m02', ['calc/fcr', 'calc/sgr'])],
  [['খাবার|খাদ্য|খাবারের|খাদ্যের', 'হিসাব|কত|পরিমাণ'], feeding],
];
const has = (ws, alt) => alt.normalize('NFC').split('|').some(a => ws.some(w => (a.length <= 2 ? w === a : w.startsWith(a))));

/** Returns { title, sections, refs, links, sure } or null when the library has no good match. */
export function answer(question) {
  const ws = words(question);
  if (!ws.length) return null;
  for (const [need, make] of TOPICS) if (need.every(n => has(ws, n))) { const a = make(question); return { ...a, sure: true, related: related(question, a.links) }; }
  const hits = search(question, 8), top = hits[0];
  if (!top || top.cover < 0.5 || top.score < 4) return null;
  return { ...from[top.kind](top.item), title: top.title, links: [top.to], sure: false, related: related(question, [top.to]) };
}
const related = (q, used) => search(q, 8).filter(h => !used.includes(h.to)).slice(0, 4).map(h => ({ to: h.to, title: h.title, text: KIND[h.kind] }));
export const section = (a, key) => arr(a[key]);

export const SAMPLES = ['আমার পুকুরের মাছ খাবার খাচ্ছে না, কী করব?', 'সকালে মাছ পানির ওপরে উঠে আসছে কেন?', 'এক একর পুকুরে কত পোনা ছাড়ব?', 'রুই মাছের খাবার কীভাবে হিসাব করব?', 'ডিম থেকে পোনা উৎপাদন করতে কী কী লাগবে?', 'Moina কীভাবে উৎপাদন করব?', 'পুকুরে অতিরিক্ত সবুজ পানি কেন হচ্ছে?', 'মাছের বৃদ্ধি কমে যাওয়ার কারণ কী?', 'গলদা চিংড়ির পানিতে লবণাক্ততা কীভাবে নিয়ন্ত্রণ করব?'];
