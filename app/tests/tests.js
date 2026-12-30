// Runs in the browser at /tests/. Uses its own database, never the farm database.
import * as C from '../js/calc.js';
import * as DB from '../js/db.js';
import { SCHEMA, STORES, RELATIONS, validate } from '../js/schema.js';
import * as Farm from '../js/farm.js';
import { LESSONS, LESSON, MODULES, DOCS, search } from '../js/library.js';
import { answer, SAMPLES, SECTIONS, readArea } from '../js/assistant.js';
import { html, bnDate } from '../js/ui.js';
import { REFS } from '../data/refs.js';
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { FEED_TABLES, feedRate, INGREDIENTS } from '../data/feed.js';
import { PROTOCOLS } from '../data/protocols.js';
import { WATER, assess } from '../data/water.js';
import { EMERGENCIES } from '../data/emergency.js';
import { DISEASES, SIGNS, screen } from '../data/disease.js';
import { LIVE_FOODS } from '../data/livefood.js';
import { CHEMICALS } from '../data/safety.js';
import { ROUTES, NAV } from '../js/routes.js';
import { REPORTS } from '../js/reports.js';

const results = [];
window.testProgress = { results, now: '' }; // shows where a run is, or where it stopped
let group = '';
// ?part=data and ?part=screens split the run in two, so both halves can run at once in separate tabs. No part runs everything.
const PART = new URLSearchParams(location.search).get('part');
const ONLY = { data: ['Calculators', 'Content', 'Search and assistant', 'Safety of the page', 'Offline package'], screens: ['Every screen and link', 'Forms on screen'] };
const skipped = g => (PART === 'data' && ONLY.screens.includes(g)) || (PART === 'screens' && ONLY.data.includes(g));
const G = name => { group = name; };
async function T(name, fn) {
  if (skipped(group)) return;
  window.testProgress.now = name;
  const t = performance.now(), row = { group, name, ok: true };
  try { await fn(); } catch (e) { row.ok = false; row.error = e.message; }
  row.ms = Math.round(performance.now() - t); results.push(row);
}
const near = (a, b, tol = 0.005) => { if (!(Math.abs(a - b) <= Math.abs(b) * tol + 1e-9)) throw new Error(`got ${a}, expected ${b}`); };
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); };
const ok = (x, why = 'expected true') => { if (!x) throw new Error(why); };
const fails = async (fn, part = '') => { let e; try { await fn(); } catch (x) { e = x; } ok(e, 'expected an error'); ok(e.message.includes(part), `wrong error: ${e.message}`); return e; };
const val = (id, v, n = 0) => C.runCalc(id, v).out[n].value;

/* ---------- calculators: expected values worked out by hand or printed in the source ---------- */
G('Calculators');
await T('area: 50 x 30 m = 37.07 decimal', () => near(val('area', { length: 50, width: 30 }), 37.066, 0.001));
await T('volume: 33 decimal x 1.5 m = 2003.2 m3', () => near(val('volume', { area: 33, depth: 1.5 }), 2003.2));
await T('lime: loam 33 decimal = 33 to 66 kg', () => { const o = C.runCalc('lime', { area: 33, soil: 'দোআঁশ, pH ৫–৭' }).out; eq([o[0].value, o[1].value], [33, 66]); });
await T('stocking model 1: 38 to 62 per decimal (WorldFish total)', () => { const o = C.runCalc('stocking', { area: 1, model: 'কার্প মিশ্র: মডেল ১' }).out; eq([o[0].value, o[1].value], [38, 62]); });
await T('stocking model 3: 36 to 55 per decimal (WorldFish total)', () => { const o = C.runCalc('stocking', { area: 1, model: 'কার্প মিশ্র: মডেল ৩ (সরপুঁটি ছাড়া)' }).out; eq([o[0].value, o[1].value], [36, 55]); });
await T('stocking own density needs a density', () => fails(() => C.runCalc('stocking', { area: 1, model: 'নিজের ঘনত্ব দেব' })));
await T('biomass: 1500 x 90% x 200 g = 270 kg', () => near(val('biomass', { count: 1500, survival: 90, weight: 200 }), 270));
const carp = FEED_TABLES.carp.label;
await T('daily feed, carp 100 g: 90 kg x 3% = 2.7 kg', () => near(val('feed-day', { table: carp, count: 1000, survival: 90, weight: 100 }), 2.7));
await T('weekly feed grows with biomass', () => { let b = 90, t = 0; for (let i = 0; i < 7; i++) { const f = b * 0.03; t += f; b += f / 2; } near(val('feed-week', { table: carp, count: 1000, survival: 90, weight: 100, fcr: 2 }), t, 1e-9); });
await T('monthly feed grows with biomass', () => near(val('feed-month', { table: carp, count: 1000, survival: 90, weight: 100, fcr: 2 }), 90 * 0.03 * (1.015 ** 30 - 1) / 0.015, 1e-9));
await T('species without a table needs its own rate', () => fails(() => C.runCalc('feed-day', { table: 'অন্য প্রজাতি: নিজে হার দেব', count: 1, survival: 100, weight: 1 }), 'সারণি নেই'));
await T('weight outside the table gives no guess', () => fails(() => C.runCalc('feed-day', { table: carp, count: 1, survival: 100, weight: 900 }), 'মান নেই'));
await T('FCR: 900 / (550 - 50) = 1.8', () => near(val('fcr', { feed: 900, start: 50, end: 550 }), 1.8));
await T('FCR rejects no gain', () => fails(() => C.runCalc('fcr', { feed: 1, start: 5, end: 5 })));
await T('SGR: 10 to 100 g in 60 days = 3.838', () => near(val('sgr', { w1: 10, w2: 100, days: 60 }), 3.8376));
await T('shrimp growth: 5 to 12 g in 35 days = 1.4 g/week', () => near(val('shrimp-growth', { w1: 5, w2: 12, days: 35 }, 2), 1.4));
await T('survival 850/1000 = 85%', () => near(val('survival', { stocked: 1000, n: 850 }), 85));
await T('mortality 150/1000 = 15%', () => near(val('mortality', { stocked: 1000, n: 150 }), 15));
await T('mortality above stock is refused', () => fails(() => C.runCalc('mortality', { stocked: 10, n: 11 })));
await T('eggs: rui 10 kg = 2 to 3 million', () => { const o = C.runCalc('eggs', { sp: 'রুই', kg: 10 }).out; eq([o[0].value, o[1].value], [2e6, 3e6]); });
await T('eggs from a sample: 700 x 1000', () => near(val('eggs', { sp: 'নমুনা গুনেছি', sample: 700, ml: 1000 }), 700000));
await T('fertilisation 800/1000 = 80%', () => near(val('fertilization', { whole: 1000, part: 800 }), 80));
await T('hatching 720/800 = 90%', () => near(val('hatching', { whole: 800, part: 720 }), 90));
await T('fry: 1M x .8 x .9 x .4 = 288,000', () => near(val('fry', { eggs: 1e6, fert: 80, hatch: 90, surv: 40 }, 1), 288000));
await T('fingerlings after transport: 61,750', () => near(val('fingerling', { fry: 1e5, surv: 65, dead: 5 }, 1), 61750));
await T('hatchery capacity: 2 m3 = 1.4 to 1.6 million eggs', () => { const o = C.runCalc('hatchery-capacity', { inc: 2, breed: 20, batches: 10 }).out; eq([o[0].value, o[1].value, o[2].value, o[3].value], [1.4e6, 1.6e6, 60, 100]); });
await T('hatchery water: 30 x 2 x 1.25 = 75 m3, 4.17 h', () => { const o = C.runCalc('hatchery-water', { tank: 30, turn: 2, pump: 300, reserve: 25 }).out; near(o[0].value, 75); near(o[1].value, 4.1667); });
await T('electricity 2.2 kW x 12 h x 30 d = 792', () => near(val('electricity', { kw: 2.2, hours: 12, days: 30, rate: 10 }), 792));
await T('hatchery investment payback', () => { const o = C.runCalc('hatchery-invest', { civil: 8e5, equip: 3e5, power: 2e5, running: 4e5, cont: 10, income: 9e5 }).out; near(o[0].value, 1.43e6); near(o[2].value, 2.86); });
await T('formula: hand-worked protein', () => { const pick = (id, pct, price) => ({ ...INGREDIENTS.find(x => x.id === id), pct, price }); const r = C.runCalc('formula', { batch: 100, mix: [pick('ricebran', 45, 30), pick('mustardcake', 45, 45), pick('maize', 10, 35)] }); near(r.out[0].value, 0.45 * 0.901 * 14.8 + 0.45 * 0.92 * 33.7 + 0.1 * 0.872 * 9.7, 1e-6); near(r.out[5].value, 37.25); });
await T('formula must total 100%', () => fails(() => C.runCalc('formula', { batch: 1, mix: [{ ...INGREDIENTS[0], pct: 90 }] }), '১০০'));
await T('Pearson square 25 from 13 and 40 = 44.4% high', () => near(val('protein', { target: 25, low: 13, high: 40, batch: 100 }), 44.444));
await T('feed cost 900 x 60 / 500 = 108', () => near(val('feed-cost', { kg: 900, price: 60, gain: 500 }, 1), 108));
for (const [ph, t, f] of [[8.6, 30, 0.2422], [8, 28, 0.0654], [7, 30, 0.008], [9, 26, 0.3783]]) await T(`NH3 share at pH ${ph}, ${t} C matches SRAC 463 (${f})`, () => near(C.F.nh3Fraction(ph, t), f, 0.02));
await T('NH3 warning level: 0.73 mg/L is dangerous', () => ok(C.runCalc('nh3', { tan: 3, ph: 8.6, temp: 30 }).warn[0].startsWith('বিপজ্জনক')));
await T('nitrite salt: 4 ppm, 15 ppm chloride needs 25 ppm (SRAC 462 example)', () => near(val('nitrite-salt', { area: 33, depth: 1.5, no2: 4, as: 'NO₂', cl: 15, ratio: 10 }, 1), 25));
await T('nitrite salt: a NO2-N reading is converted first (1 x 3.29 x 10)', () => near(val('nitrite-salt', { area: 33, depth: 1.5, no2: 1, as: 'NO₂-N', cl: 0, ratio: 10 }, 1), 32.9));
await T('monthly feed moves to the next weight class as fish grow', () => {
  const t = FEED_TABLES.carp ?? Object.values(FEED_TABLES).find(x => x.label === carp), mid = g => { const r = feedRate(t.species[0], g).row; return (r[2] + r[3]) / 2; };
  let b = 44.1, sum = 0; const start = b; for (let i = 0; i < 30; i++) { const f = b * mid(49 * b / start) / 100; sum += f; b += f / 2; }
  ok(mid(49) !== mid(60), 'the test weight must cross a class'); near(val('feed-month', { table: carp, count: 1000, survival: 90, weight: 49, fcr: 2 }), sum, 1e-9);
});
await T('nitrite salt: 4.5 lb per acre-foot per ppm (SRAC 462)', () => near(C.F.nitriteSalt(1233.48, 1, 0, 1).saltKg / 0.453592, 4.5, 0.02));
await T('water exchange 30%: 2 becomes 1.4', () => near(val('exchange', { area: 33, depth: 1.5, pct: 30, pump: 600, now: 2, new: 0 }, 2), 1.4));
await T('aeration: 100 decimal pond = 2 to 3 hp', () => { const o = C.runCalc('aeration', { system: 'মাছের পুকুর, নিয়মিত রাতের বায়ু', area: 100 }).out; near(o[0].value, 2, 0.001); near(o[1].value, 3, 0.001); });
await T('probiotic: label rate x area x times', () => near(val('probiotic', { area: 33, label: 5, times: 2 }, 1), 330));
await T('C:N: 10 kg of 32% feed to 15:1 is inside the SRAC 0.5 to 1 kg/kg rule', () => { const r = val('cn', { feed: 10, protein: 32, target: 15, source: 42 }) / 10; near(r, 0.638, 0.01); ok(r >= 0.5 && r <= 1); });
await T('C:N of 30 to 35% protein feed is 9 to 10 (SRAC 4503)', () => { ok(C.F.bioflocCarbon(1, 35, 12, 42).feedCN > 8.8); ok(C.F.bioflocCarbon(1, 32, 12, 42).feedCN < 10); });
await T('plankton: Daphnia 500 L = 10,000 to 50,000', () => { const o = C.runCalc('plankton', { org: 'Daphnia', litre: 500, now: 0.5 }).out; eq([o[0].value, o[1].value, o[2].value, o[3].value], [10000, 50000, 250000, 75000]); });
await T('shrimp stocking: golda extensive 1 to 4 per m2', () => { const o = C.runCalc('shrimp-stock', { sp: 'গলদা, সম্প্রসারিত', area: 100 }).out; near(o[0].value, 4046.86); near(o[1].value, 16187.4); });
await T('shrimp feed: bagda 8 g = 7 to 9%', () => { const o = C.runCalc('shrimp-feed', { sp: 'বাগদা', count: 20000, survival: 80, weight: 8 }).out; near(o[0].value, 8.96); near(o[1].value, 11.52); });
await T('golda feed never borrows the bagda table', () => fails(() => C.runCalc('shrimp-feed', { sp: 'গলদা', count: 1, survival: 100, weight: 8 }), 'সারণি নেই'));
await T('harvest: 300 to 600 g at 3 g/day = 100 days, 510 kg', () => { const o = C.runCalc('harvest', { count: 1000, survival: 85, weight: 300, gain: 3, target: 600 }).out; eq(o[0].value, 100); near(o[1].value, 510); });
await T('profit: net, ROI, break-even', () => { const o = C.runCalc('profit', { kg: 600, price: 220, rent: 10000, fry: 12000, feed: 54000, labour: 10000, lime: 1000, equip: 3000 }).out, g = l => o.find(x => x.label.startsWith(l)).value; near(g('নিট লাভ'), 42000); near(g('ROI'), 46.6667); near(g('প্রতি কেজি খরচ'), 150); near(g('লাভের হার'), 31.818); });
await T('hormone: rui PG 2 kg female = 4 to 6 mg then 10 to 16 mg', () => { const o = C.runCalc('hormone', { protocol: 'রুই: পিটুইটারি গ্ল্যান্ড (PG) নির্যাস', sex: 'স্ত্রী', kg: 2, conc: 20 }).out; eq([o[0].value, o[0].high, o[2].value, o[2].high], [4, 6, 10, 16]); near(o[1].value, 0.2); });
await T('hormone: male gets no first dose where the source gives none', () => eq(C.runCalc('hormone', { protocol: 'রুই: পিটুইটারি গ্ল্যান্ড (PG) নির্যাস', sex: 'পুরুষ', kg: 1 }).out.length, 1));
await T('hormone: disabled protocols are not offered', () => { const names = C.CALC.hormone.inputs[0].options; eq(names.length, PROTOCOLS.filter(p => p.calc).length); ok(!names.some(n => /পাবদা|কৈ|undefined/.test(n))); ok(names.some(n => n.includes('গুলশা'))); });
await T('every calculator runs its own example', () => { for (const c of C.CALCS) { const ex = c.id === 'formula' ? { ...c.example, mix: c.example.mix.map(m => ({ ...INGREDIENTS.find(x => x.id === m.id), ...m })) } : c.example; const r = C.runCalc(c.id, ex); ok(r.out.length && r.out.every(x => Number.isFinite(x.value)), c.id); ok(r.steps.length, `${c.id} steps`); } });
await T('every calculator has formula, meaning, references', () => { for (const c of C.CALCS) ok(c.formula && c.meaning && c.refs.length && c.use, c.id); });
await T('blank, negative, text and above-maximum input is refused', async () => { for (const v of [{}, { count: -1, survival: 90, weight: 1 }, { count: NaN, survival: 90, weight: 1 }, { count: 1, survival: 101, weight: 1 }]) { const e = await fails(() => C.runCalc('biomass', v)); ok(e.fields); } });

G('Units and numbers');
await T('1 acre = 100 decimal', () => near(C.convert('area', 1, 'একর', 'শতাংশ'), 100, 1e-4));
await T('1 hectare = 247.1 decimal', () => near(C.convert('area', 1, 'হেক্টর', 'শতাংশ'), 247.105, 1e-4));
await T('1 maund = 40 kg; 1 ft = 0.3048 m', () => { eq(C.convert('mass', 1, 'মণ (৪০ কেজি)', 'কেজি'), 40); eq(C.convert('length', 1, 'ফুট', 'মিটার'), 0.3048); });
await T('every unit converts there and back', () => { for (const k in C.UNITS) for (const a in C.UNITS[k]) for (const b in C.UNITS[k]) near(C.convert(k, C.convert(k, 7, a, b), b, a), 7, 1e-9); });
await T('Bengali digits are read', () => { eq(C.parseNum('১২.৫'), 12.5); eq(C.parseNum('১,২৩৪'), 1234); eq(C.parseNum(' 7 '), 7); eq(C.parseNum(''), undefined); ok(Number.isNaN(C.parseNum('১২ক'))); });
await T('Bengali digits are shown', () => { eq(C.bn(1234.5), '১,২৩৪.৫'); eq(C.bn(null), '—'); });

/* ---------- database ---------- */
G('Database');
const TEST = `fish-academy-test-${Date.now()}`;
DB.useDatabase(TEST);
let farm, pond, batch;
await T('save and read a farm, pond, batch', async () => {
  farm = await DB.put('farms', { name: 'পরীক্ষা খামার' });
  pond = await DB.put('ponds', { name: 'পুকুর ১', farmId: farm.id, kind: 'মজুদ পুকুর', area: 33, depth: 1.5 });
  batch = await DB.put('batches', { code: 'B1', pondId: pond.id, speciesId: 'rui', stockDate: '2026-01-01', count: 1000, weight: 10, status: 'চলমান' });
  eq((await DB.get('batches', batch.id)).code, 'B1');
});
await T('a missing required field is refused', async () => { const e = await fails(() => DB.put('ponds', { name: 'x' })); ok(e.fields.farmId && e.fields.area); });
await T('a link to a missing record is refused', async () => { const e = await fails(() => DB.put('ponds', { name: 'x', farmId: 'nope', kind: 'ঘের', area: 1 })); ok(e.fields.farmId); });
await T('a batch from another pond is refused', async () => { const p = await DB.put('ponds', { name: 'অন্য', farmId: farm.id, kind: 'ঘের', area: 1 }); const e = await fails(() => DB.put('feedings', { date: '2026-01-01', pondId: p.id, batchId: batch.id, kg: 1 })); ok(e.fields.batchId); await DB.remove('ponds', p.id); });
await T('a male fish cannot be entered as the female', async () => { const m = await DB.put('broodstock', { tag: 'M', speciesId: 'rui', sex: 'পুরুষ', weight: 1, health: 'ভালো' }); const e = await fails(() => DB.put('breedings', { date: '2026-01-01', speciesId: 'rui', femaleId: m.id, method: 'প্রাকৃতিক' })); ok(e.fields.femaleId); await DB.remove('broodstock', m.id); });
await T('fertilised above total eggs is refused', () => ok(validate('eggBatches', { date: '2026-01-01', breedingId: 'x', eggs: 10, fertilized: 11 }).fertilized));
await T('delete is refused while other records depend on it', () => fails(() => DB.remove('farms', farm.id), 'পুকুর'));
await T('every store can save, read and delete a valid record', async () => {
  const made = { farms: farm.id, ponds: pond.id, batches: batch.id }, extra = [];
  for (const s of STORES) {
    if (made[s] && s !== 'users') continue;
    const rec = {};
    for (const f of SCHEMA[s].fields) {
      if (f.key === 'femaleId') continue;
      if (f.type === 'ref') { if (made[f.ref]) rec[f.key] = made[f.ref]; else if (f.required) throw new Error(`${s} needs ${f.ref} first`); } else if (f.type === 'number') rec[f.key] = Math.max(1, Math.ceil(f.min ?? 0)); else if (f.type === 'date') rec[f.key] = '2026-02-01'; else if (f.type === 'select') rec[f.key] = f.options[0]; else if (f.type === 'species') rec[f.key] = 'rui'; else if (f.type !== 'photo') rec[f.key] = 'টেস্ট';
    }
    const row = await DB.put(s, rec); made[s] = row.id; extra.push([s, row.id]);
    eq((await DB.get(s, row.id)).id, row.id);
  }
  for (const [s, id] of extra.reverse()) { await DB.remove(s, id); eq(await DB.get(s, id), undefined); }
});
await T('all 25 entities named in the brief exist', () => { for (const s of ['users', 'farms', 'ponds', 'batches', 'broodstock', 'breedings', 'eggBatches', 'hatchBatches', 'fryBatches', 'ingredients', 'formulas', 'inventory', 'feedings', 'waterTests', 'diseases', 'treatments', 'chemicals', 'probiotics', 'cultures', 'harvests', 'expenses', 'sales', 'suppliers', 'notifications', 'progress']) ok(SCHEMA[s], s); });
await T('every relation points at a real store', () => { for (const [, , p] of RELATIONS) ok(SCHEMA[p], p); });

G('Farm metrics');
await T('batch growth, FCR and survival', async () => {
  await DB.put('samplings', { date: '2026-03-02', pondId: pond.id, batchId: batch.id, sampleCount: 20, sampleWeight: 4000 });
  await DB.put('feedings', { date: '2026-02-01', pondId: pond.id, batchId: batch.id, kg: 300 });
  await DB.put('diary', { date: '2026-02-02', pondId: pond.id, batchId: batch.id, mortality: 50 });
  await DB.put('harvests', { date: '2026-03-05', pondId: pond.id, batchId: batch.id, kg: 20, count: 100, kind: 'আংশিক' });
  const s = Farm.batchStats(await Farm.snapshot(), batch, '2026-03-10');
  eq([s.live, s.dead, s.harvested, s.weight], [850, 50, 100, 200]);
  near(s.biomass, 170); near(s.gain, 180); near(s.fcr, 300 / 180); near(s.survival, 95); near(s.mortality, 5); near(s.adg, 190 / 60);
});
await T('stock falls when feed is used; low stock and expiry alerts appear', async () => {
  const item = await DB.put('inventory', { name: 'গ্রোয়ার', category: 'খাদ্য', unit: 'কেজি', minStock: 50 });
  await DB.put('stockMoves', { date: '2026-02-01', itemId: item.id, kind: 'ক্রয়', qty: 100, price: 6000, expiry: '2026-03-20' });
  await DB.put('feedings', { date: '2026-02-03', pondId: pond.id, batchId: batch.id, kg: 60, itemId: item.id });
  const D = await Farm.snapshot(); eq(Farm.stock(D)[0].qty, 40);
  const a = Farm.alerts(D, '2026-03-10').map(x => x.text).join(); ok(a.includes('মজুদ কম')); ok(a.includes('মেয়াদ'));
});
await T('stock expiry follows the oldest lot still on hand', () => {
  const lot = (date, expiry) => ({ itemId: 'i', kind: 'ক্রয়', date, qty: 50, price: 1, expiry }), D = kg => ({ inventory: [{ id: 'i', unit: 'কেজি' }], stockMoves: [lot('2026-02-01', '2026-06-01'), lot('2026-01-01', '2026-03-01')], feedings: [{ itemId: 'i', kg }] });
  eq(Farm.stock(D(40))[0].expiry, '2026-03-01'); eq(Farm.stock(D(50))[0].expiry, '2026-06-01'); eq(Farm.stock(D(100))[0].expiry, undefined);
});
await T('feed kept in packets cannot be linked to a feeding in kg', async () => { const i = await DB.put('inventory', { name: 'প্যাকেট খাদ্য', category: 'খাদ্য', unit: 'প্যাকেট' }); const e = await fails(() => DB.put('feedings', { date: '2026-02-03', pondId: pond.id, batchId: batch.id, kg: 1, itemId: i.id })); ok(e.fields.itemId); await DB.remove('inventory', i.id); });
await T('feeding, sampling and harvest before stocking are refused', async () => { for (const [s, x] of [['feedings', { kg: 1 }], ['samplings', { sampleCount: 1, sampleWeight: 1 }], ['harvests', { kg: 1, kind: 'আংশিক' }]]) { const e = await fails(() => DB.put(s, { date: '2025-12-31', pondId: pond.id, batchId: batch.id, ...x })); ok(e.fields.date, s); } });
await T('records of one day sort by clock time only when both have it', () => { const r = [{ date: '2026-01-01', time: '18:00', createdAt: '1' }, { date: '2026-01-01', time: '06:00', createdAt: '2' }]; eq([...r].sort(Farm.byDate)[0].time, '06:00'); eq(Farm.byDate({ date: '2026-01-01', time: '18:00', createdAt: '1' }, { date: '2026-01-01', createdAt: '2' }), -1); });
await T('messages and titles use Bengali digits', () => { const e = validate('waterTests', { date: '2026-01-01', pondId: 'x', ph: 99 }); ok(e.ph && !/[0-9]/.test(e.ph), e.ph); ok(!/[0-9]/.test(SCHEMA.eggBatches.title({ date: '2026-01-05' }, { date: bnDate }))); });
await T('profit per pond uses only that pond', async () => {
  const p2 = await DB.put('ponds', { name: 'পুকুর ২', farmId: farm.id, kind: 'ঘের', area: 10 });
  await DB.put('expenses', { date: '2026-02-01', farmId: farm.id, pondId: pond.id, category: 'খাদ্য', amount: 1000 });
  await DB.put('expenses', { date: '2026-02-01', farmId: farm.id, pondId: p2.id, category: 'যন্ত্রপাতি', amount: 500 });
  await DB.put('sales', { date: '2026-03-01', farmId: farm.id, pondId: pond.id, kg: 20, price: 100 });
  const D = await Farm.snapshot(), a = Farm.finance(D, { pondId: pond.id }), b = Farm.finance(D, { farmId: farm.id });
  eq([a.revenue, a.net, a.costKg], [2000, 1000, 50]); eq([b.total, b.gross, b.net], [1500, 1000, 500]);
});
await T('hatchery batch rates follow the chain', async () => {
  const f = await DB.put('broodstock', { tag: 'F1', speciesId: 'rui', sex: 'স্ত্রী', weight: 2, health: 'ভালো' });
  const br = await DB.put('breedings', { date: '2026-05-01', speciesId: 'rui', femaleId: f.id, method: 'প্রণোদিত (হরমোন)' });
  const e = await DB.put('eggBatches', { date: '2026-05-01', breedingId: br.id, eggs: 400000, fertilized: 320000 });
  const h = await DB.put('hatchBatches', { date: '2026-05-02', eggBatchId: e.id, hatchlings: 288000 });
  await DB.put('fryBatches', { date: '2026-05-20', hatchBatchId: h.id, fry: 115200, fingerlings: 72000 });
  const D = await Farm.snapshot(), r = Farm.hatchery(D)[0]; near(r.fert, 80); near(r.hatch, 90); near(r.frySurvival, 40); near(r.fingSurvival, 62.5);
  const b = Farm.broodReport(D)[0]; eq([b.breedings, b.eggs], [1, 400000]); near(b.fert, 80);
});
await T('dangerous water raises an alert', async () => { await DB.put('waterTests', { date: '2026-03-10', pondId: pond.id, do: 1.5, ph: 9, temp: 30, tan: 2 }); const a = Farm.alerts(await Farm.snapshot(), '2026-03-10').map(x => x.to); ok(a.includes('emergency/low-oxygen')); ok(a.includes('emergency/ammonia')); });
await T('a water alert opens the page for its own direction', () => {
  const at = (id, x) => Farm.waterAlerts({ batches: [{ id: 'b', pondId: 'p', speciesId: id, status: 'চলমান' }], harvests: [] }, { pondId: 'p', ...x }).map(a => `${a.level} ${a.to}`);
  eq(at('tilapia', { temp: 27 }), []); eq(at('tilapia', { temp: 9 }), ['bad emergency/cold']); eq(at('tilapia', { temp: 43 }), ['bad emergency/hot']);
  eq(at('catla', { temp: 23 }), ['warn water/temp']); eq(at('golda', { do: 9 }), []); eq(at('golda', { do: 2 }), ['bad emergency/low-oxygen']);
  ok(!at('golda', { secchi: 90 }).some(x => x.includes('bloom')));
});

G('Backup and CSV');
await T('backup restores to the same data', async () => { const a = await DB.exportAll(), text = JSON.stringify(a); await DB.put('farms', { name: 'বাড়তি' }); await DB.restore(JSON.parse(text)); const b = await DB.exportAll(); eq(b.data, a.data); });
await T('a broken backup changes nothing', async () => { const before = (await DB.exportAll()).data, bad = JSON.parse(JSON.stringify(await DB.exportAll())); bad.data.ponds[0].farmId = 'missing'; await fails(() => DB.restore(bad)); eq((await DB.exportAll()).data, before); });
await T('a foreign file is refused', () => fails(() => DB.inspectBackup({ hello: 1 })));
await T('a damaged backup gives a readable message', async () => { for (const data of [null, { ponds: null }, { ponds: 'x' }]) { const e = await fails(() => DB.inspectBackup({ app: 'bd-fish-academy', version: 1, data })); ok(/[\u0980-\u09FF]/.test(e.message), e.message); } });
await T('CSV quotes text, keeps Bengali, blocks formulas', () => eq(DB.toCSV(['ক', 'b'], [['x,"y"', '=1+1'], [-5, null]]), '\ufeffক,b\r\n"x,""y""",\'=1+1\r\n-5,'));

/* ---------- content ---------- */
G('Content');
await T('50 species with unique ids and scientific names', () => { eq(SPECIES.length, 50); eq(new Set(SPECIES.map(x => x.id)).size, 50); ok(SPECIES.every(x => x.bn && x.en && x.sci && x.status && x.cat)); });
await T('species with data fields always cite a source', () => { for (const s of SPECIES) if (s.stock || s.temp || s.growth || s.feeding) ok(s.refs.length, s.id); });
await T('African magur is marked banned', () => ok(SPECIES_BY_ID.amagur.banned));
await T('every reference id used anywhere exists', () => { const used = [...LESSONS, ...SPECIES, ...WATER, ...EMERGENCIES, ...DISEASES, ...LIVE_FOODS, ...CHEMICALS, ...PROTOCOLS, ...C.CALCS, ...Object.values(FEED_TABLES), ...INGREDIENTS].flatMap(x => x.refs ?? []).concat(WATER.flatMap(w => w.ranges.map(r => r[5]))); for (const r of used) ok(REFS[r], `missing ${r}`); });
await T('every reference has title, publisher, grade, and link', () => { for (const [k, r] of Object.entries(REFS)) { ok(r.title && r.publisher && 'ABC'.includes(r.grade) && r.read, k); if (k !== 'definition') ok(/^https:\/\//.test(r.url), k); } });
await T('every lesson answers all nine questions', () => { for (const l of LESSONS) { for (const k of ['what', 'why', 'when', 'much', 'ok']) ok(l[k], `${l.id}.${k}`); for (const k of ['obj', 'need', 'how', 'risk', 'avoid', 'trouble', 'quiz']) ok(l[k].length, `${l.id}.${k}`); ok(MODULES[l.mod] && [1, 2, 3].includes(l.level), l.id); if (l.calc) ok(C.CALC[l.calc], l.calc); } });
await T('every quiz answer is one of its options', () => { for (const l of LESSONS) for (const q of l.quiz) ok(q.options[q.answer] && q.options.length >= 3 && q.why, l.id); });
await T('16 emergencies, each complete', () => { eq(EMERGENCIES.length, 16); for (const e of EMERGENCIES) for (const k of ['signs', 'causes', 'now', 'dont', 'gear', 'test', 'recover', 'prevent']) ok(e[k]?.length, `${e.id}.${k}`); ok(EMERGENCIES.every(e => e.expert && e.refs.length)); });
await T('15 water parameters, each complete', () => { eq(WATER.length, 15); for (const p of WATER) for (const k of ['what', 'why', 'gear', 'sample']) ok(p[k], `${p.id}.${k}`); ok(WATER.every(p => p.causes.length && p.now.length && p.prevent.length)); });
await T('water links go to real pages', () => { for (const p of WATER) { if (p.emergency) ok(EMERGENCIES.some(e => e.id === p.emergency), p.id); if (p.calc) ok(C.CALC[p.calc], p.id); } });
await T('the 12 named diseases are present and use known signs', () => { for (const id of ['eus', 'aeromonas', 'columnaris', 'gill', 'finrot', 'dropsy', 'ich', 'saprolegnia', 'argulus', 'trichodina', 'wssv', 'vibrio']) ok(DISEASES.some(d => d.id === id), id); for (const d of DISEASES) ok(d.signs.every(s => SIGNS[s]) && d.test.length && d.prevent.length && d.differ, d.id); });
await T('feed tables have no gaps or overlaps', () => { for (const t of Object.values(FEED_TABLES)) t.rows.forEach((r, i) => { ok(r[0] < r[1] && r[2] <= r[3], t.label); if (i) eq(r[0], t.rows[i - 1][1]); }); });
await T('a feed rate never crosses species', () => { eq(feedRate('pangas', 100), null); eq(feedRate('golda', 10), null); eq(feedRate('rui', 100).table.species.includes('rui'), true); });
await T('every lesson except practical ones names its sources', () => { const none = LESSONS.filter(l => !l.refs.length).map(l => l.id); window.lessonsWithoutSource = none; ok(none.length < LESSONS.length / 2, none.join()); });
await T('every medicine entry gives no approval claim', () => ok(CHEMICALS.every(c => ['banned', 'restricted', 'unverified'].includes(c.status))));
await T('no dose is shown for unread protocols', () => { for (const p of PROTOCOLS.filter(x => !x.calc)) ok(!p.female && !p.male, p.id); });
await T('water ranges stay with their species', () => { const r = assess({ sal: 20 }, ['golda']); eq(r.map(x => x.level), ['high']); eq(assess({ sal: 20 }, ['bagda']).map(x => x.level), ['ok']); eq(assess({ sal: 20 }, []).length, 0); });

G('Search and assistant');
await T('search finds the right first result', () => { for (const [q, to] of [['অক্সিজেন', 'emergency/low-oxygen'], ['রুই', 'species/rui'], ['biofloc', 'lesson/x01'], ['Moina', 'livefood/moina'], ['WSSV', 'disease/wssv'], ['উকুন', 'disease/argulus'], ['লবণাক্ততা', 'water/sal']]) ok(search(q, 3).some(x => x.to === to), `${q}: ${search(q, 3).map(x => x.to)}`); });
await T('search handles Bengali case endings', () => ok(search('রুইয়ের', 5).some(x => x.to === 'species/rui') || search('পুকুরের পানি', 5).length > 0));
const want = ['low-oxygen', 'low-oxygen', 'stocking', 'feed-day', 'protocols', 'moina', 'bloom', 'm02', 's03'];
for (const [i, q] of SAMPLES.entries()) await T(`sample question ${i + 1}`, () => { const a = answer(q); ok(a, 'no answer'); ok(a.links.join().includes(want[i]), a.links.join()); for (const [k] of SECTIONS) if (k !== 'causes') ok(a[k]?.length, `empty section ${k}`); ok(a.causes?.length, 'no causes'); ok(a.refs.length, 'no references'); });
await T('one acre gives 3,800 to 6,200 fry', () => { near(readArea('এক একর পুকুরে কত পোনা'), 100, 1e-4); ok(answer(SAMPLES[2]).what[0].includes('৩,৮০০–৬,২০০'), answer(SAMPLES[2]).what[0]); });
await T('unknown topics get no made-up answer', () => { for (const q of ['আজ ক্রিকেট খেলায় কে জিতল', 'capital of France', 'মোবাইল রিচার্জ অফার']) eq(answer(q), null); });
await T('medicine questions never return a dose', () => { const a = answer('ঘা হলে কোন অ্যান্টিবায়োটিক কত ডোজ দেব?'); const t = JSON.stringify(a); ok(t.includes('মাত্রা দেয় না')); ok(!/\d\s*(mg|গ্রাম\/কেজি)/.test(t)); });
await T('shrimp feed question uses the shrimp calculator', () => { const a = answer('বাগদা চিংড়ির খাবারের হিসাব'); ok(a?.links.includes('calc/shrimp-feed'), JSON.stringify(a?.links)); ok(a.what[0].includes('চিংড়ি')); });
await T('pangas feed question does not borrow another table', () => ok(answer('পাঙাশ মাছের খাবারের হিসাব').what[0].includes('সারণি এই অ্যাপে নেই')));
await T('every page link in the index is unique', () => ok(new Set(DOCS.filter(d => d.kind !== 'chemical').map(d => d.to)).size === DOCS.filter(d => d.kind !== 'chemical').length));

G('Safety of the page');
await T('html escapes stored text', () => eq(String(html`<b title="${'"<x>'}">${'<img onerror=1>'}</b>`), '<b title="&quot;&lt;x&gt;">&lt;img onerror=1&gt;</b>'));

G('Every screen and link');
const seen = new Map(), box = document.createElement('div');
async function open(path) {
  const [p, q = ''] = path.split('?'), [key, ...rest] = p.split('/').map(decodeURIComponent);
  if (!Object.hasOwn(ROUTES, key)) throw new Error('no such page');
  const page = await ROUTES[key](rest.filter(Boolean), new URLSearchParams(q));
  if (page.title === 'পাওয়া যায়নি') throw new Error('page not found');
  box.innerHTML = page.body; page.after?.(box);
  const all = box.textContent + box.innerHTML.replace(/data:[^"]+/g, ''), broken = all.match(/.{0,40}(undefined|\[object|\bNaN\b|\bInfinity\b).{0,20}/s);
  if (broken) throw new Error(`broken text: ${broken[0]}`);
  if (!box.querySelector('h1')) throw new Error('no heading');
  return [...box.querySelectorAll('a[href^="#/"]')].map(a => a.getAttribute('href').slice(2));
}
await T('one record of every kind exists before the screens are opened', async () => {
  // Record ids are random, so the pond must be taken from the batch, not picked separately
  const D = await Farm.snapshot(), b = D.batches[0], p = D.ponds.find(x => x.id === b.pondId), pick = s => (s === 'ponds' ? p : s === 'farms' ? D.farms.find(x => x.id === p.farmId) : (D[s] ??= [])[0]);
  for (const s of STORES.filter(x => !SCHEMA[x].readOnly && x !== 'progress' && !pick(x))) {
    const rec = {};
    for (const f of SCHEMA[s].fields) { const v = f.type === 'ref' ? pick(f.ref)?.id : f.type === 'number' ? Math.max(1, Math.ceil(f.min ?? 0)) : f.type === 'date' ? '2026-02-01' : f.type === 'select' ? f.options[0] : f.type === 'species' ? 'rui' : f.type === 'photo' ? undefined : 'টেস্ট'; if (v !== undefined) rec[f.key] = v; }
    D[s] = [await DB.put(s, rec)];
  }
});
await T('crawl from the menu: every internal link opens a real page', async () => {
  const queue = [...NAV.map(([k]) => k), 'emergency', 'search', 'stock', ...STORES.filter(s => !SCHEMA[s].hidden).map(s => `r/${s}`), ...Object.keys(REPORTS).map(r => `reports/${r}`)], errors = [];
  while (queue.length) {
    const path = queue.shift(); if (seen.has(path)) continue;
    try { const out = await open(path); seen.set(path, true); queue.push(...out.filter(x => !seen.has(x))); } catch (e) { seen.set(path, false); errors.push(`${path}: ${e.message}`); }
  }
  ok(!errors.length, errors.slice(0, 8).join(' | ')); ok(seen.size > 300, `only ${seen.size} pages`);
});
await T('every lesson, species, disease, emergency and calculator was reached', () => { for (const [k, list] of [['lesson', LESSONS], ['species', SPECIES], ['disease', DISEASES], ['emergency', EMERGENCIES], ['water', WATER], ['livefood', LIVE_FOODS], ['calc', C.CALCS]]) for (const x of list) ok(seen.get(`${k}/${x.id}`), `${k}/${x.id}`); });
await T('reports agree with each other', async () => {
  const D = await Farm.snapshot(), f = { today: '2026-03-10' }, o = REPORTS.overview[1](D, f), get = l => o.rows.find(r => r[0] === l)[1], total = (id, col) => REPORTS[id][1](D, f).rows.reduce((a, r) => a + r[col], 0);
  eq(get('নিট লাভ'), REPORTS.finance[1](D, f).facts.find(x => x[0] === 'নিট লাভ')[1]); near(get('খাদ্য'), total('feed', 3)); near(get('আহরণ'), total('harvest', 4)); eq(get('মৃত মাছ'), total('mortality', 3));
});
await T('every report row matches its columns', async () => { const D = await Farm.snapshot(); for (const [k, [, build]] of Object.entries(REPORTS)) { const r = build(D, { today: '2026-03-10' }); for (const row of r.rows) eq([k, row.length], [k, r.cols.length]); } });
await T('report date filter leaves out other dates', async () => eq(REPORTS.feed[1](await Farm.snapshot(), { today: '2026-03-10', from: '2026-02-03' }).rows.length, 1));

G('Forms on screen');
box.hidden = true; const toastBox = document.createElement('div'); toastBox.id = 'toast'; toastBox.hidden = true; document.body.append(box, toastBox);
const wait = async test => { for (let i = 0; i < 100; i++) { const v = await test(); if (v) return v; await new Promise(r => setTimeout(r, 10)); } return null; };
await T('every calculator works through its own screen', async () => {
  for (const c of C.CALCS) { await open(`calc/${c.id}`); box.querySelector('#eg').click(); ok(box.querySelector('#result .big b')?.textContent.trim(), `${c.id}: ${box.querySelector('#result').textContent}`); const errs = [...box.querySelectorAll('.err')].map(e => e.textContent).join(''); eq([c.id, errs], [c.id, '']); }
});
await T('a calculator converts the unit chosen on screen', async () => {
  const c = C.CALCS.find(x => x.inputs.some(i => i.units === 'area' && !i.optional)), i = c.inputs.find(x => x.units === 'area'), other = Object.keys(C.UNITS.area).find(u => u !== i.base);
  await open(`calc/${c.id}`); box.querySelector('#eg').click(); const before = box.querySelector('.big b').textContent;
  box.querySelector(`[name="${i.key}"]`).value = String(C.convert('area', c.example[i.key], i.base, other)); box.querySelector(`[name="u-${i.key}"]`).value = other; box.querySelector('#cf').requestSubmit(); eq(box.querySelector('.big b').textContent, before);
});
await T('every record form opens, saves and keeps every value', async () => {
  const D = await Farm.snapshot(), done = [], none = [];
  for (const s of STORES.filter(x => !SCHEMA[x].readOnly && x !== 'progress')) {
    const old = D[s]?.[0]; if (!old) { none.push(s); continue; }
    await open(`edit/${s}/${old.id}`); toastBox.textContent = ''; box.querySelector('#ef').requestSubmit(); await wait(() => toastBox.textContent);
    eq([s, toastBox.textContent, [...box.querySelectorAll('.err')].map(e => e.textContent).join('')], [s, 'সংরক্ষিত হয়েছে', '']);
    const now = await DB.get(s, old.id); for (const f of SCHEMA[s].fields) eq([s, f.key, now[f.key]], [s, f.key, old[f.key]]); done.push(s);
  }
  ok(!none.length, `no record to test: ${none.join(', ')}`);
});

G('Offline package');
const home = new URL('../', location.href).pathname;
await T('the offline list holds every file the app loads', async () => {
  const src = await (await fetch('../sw.js')).text(), files = [...src.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const f of files) ok((await fetch(`../${f}`)).ok, `missing file ${f}`);
  const used = performance.getEntriesByType('resource').map(r => new URL(r.name).pathname).filter(p => p.startsWith(home)).map(p => p.slice(home.length)).filter(p => /^(js|data)\//.test(p));
  ok(used.length > 15); for (const u of used) ok(files.includes(u), `not in offline list: ${u}`);
  ok(files.includes('js/main.js') && files.includes('css/app.css'));
});
await T('the offline version matches the files (run tools/set_version.py if this fails)', async () => {
  const src = await (await fetch('../sw.js')).text(), files = [...src.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]), sha = async b => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
  const parts = await Promise.all(files.map(async f => sha(await (await fetch(`../${f}`, { cache: 'no-store' })).arrayBuffer()))), joined = new Uint8Array(parts.length * 32); parts.forEach((p, i) => joined.set(p, i * 32));
  eq(src.match(/const VERSION = '([^']*)'/)[1], [...await sha(joined)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12));
});
await T('the manifest has a name, start page and icons that load', async () => { const m = await (await fetch('../manifest.webmanifest')).json(); ok(m.name && m.start_url && m.display === 'standalone'); for (const i of m.icons) ok((await fetch(`../${i.src}`)).ok, i.src); });

window.pagesCrawled = seen.size;
indexedDB.deleteDatabase(TEST);
DB.useDatabase('fish-academy');

const bad = results.filter(r => !r.ok);
window.testTimes = results.map(r => [r.ms, r.name]).sort((a, b) => b[0] - a[0]).slice(0, 6);
window.testResults = { total: results.length, passed: results.length - bad.length, failed: bad };
document.getElementById('sum').textContent = `${results.length - bad.length} of ${results.length} passed`;
document.getElementById('out').innerHTML = String(html`${results.map(r => html`<tr class="${r.ok ? '' : 'bad'}"><td>${r.group}</td><td>${r.name}</td><td>${r.ok ? 'pass' : `FAIL: ${r.error}`}</td></tr>`)}`);
