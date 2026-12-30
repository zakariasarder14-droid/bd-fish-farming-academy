// One index over all stored content, plus offline Bengali search.
import { LESSONS_1 } from '../data/lessons-1.js';
import { LESSONS_2 } from '../data/lessons-2.js';
import { LESSONS_3 } from '../data/lessons-3.js';
import { SPECIES } from '../data/species.js';
import { WATER } from '../data/water.js';
import { EMERGENCIES } from '../data/emergency.js';
import { DISEASES, SIGNS } from '../data/disease.js';
import { LIVE_FOODS } from '../data/livefood.js';
import { CHEMICALS } from '../data/safety.js';
import { CALCS } from './calc.js';

const split = v => (v ? v.split('|') : []);
export const LESSONS = [...LESSONS_1, ...LESSONS_2, ...LESSONS_3].map(l => ({ ...l, obj: split(l.obj), need: split(l.need), how: split(l.how), risk: split(l.risk), avoid: split(l.avoid), trouble: split(l.trouble), quiz: l.quiz.map(([q, o, a, w]) => ({ q, options: o.split('|'), answer: a, why: w })) }));
export const LESSON = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export const MODULES = {
  academy: ['মাছ চাষ একাডেমি', 'মাছ চাষের ধরন ও পরিকল্পনা'], pond: ['পুকুরের কাজ', 'প্রস্তুতি থেকে আহরণ'], algae: ['শৈবাল ও প্লাংকটন', 'পানির রং বোঝা'], organic: ['জৈব চাষ', 'প্রাকৃতিক সার ও কম রাসায়নিক'], probiotic: ['প্রোবায়োটিক', 'কী কাজ করে, কী করে না'],
  hatchery: ['হ্যাচারি নির্মাণ', 'জায়গা, পানি, ট্যাংক ও বিদ্যুৎ'], breeding: ['কৃত্রিম প্রজনন', 'ব্রুড থেকে আঙুলে পোনা'], feed: ['খাদ্য ও পুষ্টি', 'কেনা ও নিজে বানানো খাদ্য'], shrimp: ['চিংড়ি চাষ', 'গলদা, বাগদা ও অন্যান্য'],
  biofloc: ['বায়োফ্লক', 'ফ্লক, কার্বন ও বায়ু'], ras: ['আরএএস', 'পানি শোধন করে পুনর্ব্যবহার'], monitor: ['বৃদ্ধি পর্যবেক্ষণ', 'নমুনা ওজন ও কারণ খোঁজা'], business: ['খামার ব্যবসা', 'হিসাব, লাভ ও নিয়ম'],
};
export const LEVELS = { 1: 'শুরু', 2: 'মাঝারি', 3: 'উচ্চতর' };

/* ---------- search ---------- */
const SUFFIX = ['গুলোর', 'গুলিকে', 'গুলোকে', 'গুলোতে', 'গুলো', 'গুলি', 'দের', 'টির', 'টাকে', 'টি', 'টা', 'ের', 'কে', 'তে', 'য়ে', 'র', 'ে', 'ও', 'ই'].map(x => x.normalize('NFC'));
const STOP = new Set(['কী', 'কি', 'কেন', 'কিভাবে', 'কীভাবে', 'করব', 'করবো', 'করতে', 'আমার', 'এক', 'একটি', 'হয়', 'হচ্ছে', 'এবং', 'ও', 'বা', 'থেকে', 'জন্য', 'না', 'কত', 'করা', 'করে', 'হবে', 'লাগবে', 'আছে', 'কোন', 'যাবে', 'দেব', 'কখন', 'the', 'a', 'of', 'in', 'how', 'to', 'is', 'what'].map(x => x.normalize('NFC')));
export const norm = s => String(s).normalize('NFC').toLowerCase().replace(/[\u200b-\u200d]/g, '').replace(/[০-৯]/g, c => '০১২৩৪৫৬৭৮৯'.indexOf(c));
export function stem(w) {
  for (const s of SUFFIX) if (w.endsWith(s) && w.length - s.length >= 3) return w.slice(0, -s.length);
  return w;
}
export const words = s => norm(s).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
const terms = s => { const all = words(s), keep = all.filter(w => !STOP.has(w)); return [...new Set((keep.length ? keep : all).map(stem))]; };

const flat = v => (Array.isArray(v) ? v.map(flat).join(' ') : v && typeof v === 'object' ? Object.values(v).map(flat).join(' ') : typeof v === 'string' ? v : '');
const doc = (kind, id, title, sub, to, keys, body, item) => ({ kind, id, title, sub, to, item, t: ` ${words(`${title} ${sub}`).join(' ')}`, k: ` ${words(keys ?? '').join(' ')}`, b: ` ${words(flat(body)).join(' ')}` });
export const KIND = { emergency: 'জরুরি', lesson: 'পাঠ', species: 'মাছ', water: 'পানি', disease: 'রোগ', livefood: 'জীবন্ত খাদ্য', chemical: 'রাসায়নিক', calc: 'ক্যালকুলেটর' };
export const DOCS = [
  ...EMERGENCIES.map(x => doc('emergency', x.id, x.title, '', `emergency/${x.id}`, x.keys, [x.signs, x.causes, x.now], x)),
  ...LESSONS.map(x => doc('lesson', x.id, x.title, x.en, `lesson/${x.id}`, MODULES[x.mod][0], [x.what, x.why, x.how, x.much, x.trouble], x)),
  ...SPECIES.map(x => doc('species', x.id, x.bn, `${x.en} ${x.sci}`, `species/${x.id}`, x.cat, [x.note, x.feedHabit, x.habitat, x.season], x)),
  ...WATER.map(x => doc('water', x.id, x.title, x.en, `water/${x.id}`, '', [x.what, x.why, x.causes, x.now], x)),
  ...DISEASES.map(x => doc('disease', x.id, x.title, x.en, `disease/${x.id}`, x.type, [x.cause, x.look, x.signs.map(s => SIGNS[s]), x.prevent], x)),
  ...LIVE_FOODS.map(x => doc('livefood', x.id, x.title, x.en, `livefood/${x.id}`, x.group, [x.what, x.why, x.how, x.needs], x)),
  ...CHEMICALS.map(x => doc('chemical', x.id, x.name, x.en, 'safety', x.group, [x.why], x)),
  ...CALCS.map(x => doc('calc', x.id, x.title, x.use, `calc/${x.id}`, 'হিসাব ক্যালকুলেটর', [x.meaning, x.formula], x)),
];

/** Word-prefix search. Title hits weigh most. Returns docs with a score and the share of query words found. */
export function search(query, limit = 30, kinds) {
  const q = terms(query);
  if (!q.length) return [];
  const out = [];
  for (const d of DOCS) {
    if (kinds && !kinds.includes(d.kind)) continue;
    let score = 0, hit = 0;
    for (const w of q) {
      const p = ` ${w}`, s = (d.t.includes(p) ? 6 : 0) + (d.k.includes(p) ? 4 : 0) + (d.b.includes(p) ? 1 : 0);
      if (s) hit++;
      score += s;
    }
    if (hit) out.push({ ...d, score: score * hit / q.length + (d.kind === 'emergency' ? 0.5 : 0), cover: hit / q.length });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
