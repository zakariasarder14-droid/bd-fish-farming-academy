// Farm metrics worked out from saved records. Pure functions over a snapshot, so tests can check them.
import { STORES } from './schema.js';
import { all } from './db.js';
import { F, bn } from './calc.js';
import { bnDate } from './ui.js';
import { assess, WATER } from '../data/water.js';

export async function snapshot(stores = STORES) {
  return Object.fromEntries(await Promise.all(stores.map(async s => [s, await all(s)])));
}
export const sum = (rows, f) => rows.reduce((x, r) => x + (f(r) || 0), 0);
/** Oldest first. Within a day, clock times are compared only when both records have one. */
export const byDate = (a, b) => {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const key = a.time && b.time ? 'time' : 'createdAt', x = a[key] ?? '', y = b[key] ?? '';
  return x < y ? -1 : x > y ? 1 : 0;
};
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
export const inRange = (r, from, to) => (!from || r.date >= from) && (!to || r.date <= to);

/** Performance of one fish batch. `estimated` lists the figures that rest on an assumption. */
export function batchStats(D, b, today) {
  const only = D.batches.filter(x => x.pondId === b.pondId).length === 1;
  const samples = D.samplings.filter(x => x.batchId === b.id).sort(byDate);
  const points = [{ date: b.stockDate, weight: b.weight }, ...samples.map(x => ({ date: x.date, weight: x.sampleWeight / x.sampleCount, length: x.length, live: x.liveCount }))];
  const last = points.at(-1), estimated = [];
  const deaths = D.diary.filter(x => x.batchId === b.id || (only && !x.batchId && x.pondId === b.pondId));
  const dead = sum(deaths, x => x.mortality);
  const crops = D.harvests.filter(x => x.batchId === b.id);
  const cropCount = x => x.count ?? Math.round(x.kg * 1000 / last.weight);
  if (crops.some(x => x.count === undefined)) estimated.push('আহরণের সংখ্যা');
  const harvested = sum(crops, cropCount), harvestKg = sum(crops, x => x.kg);
  const counted = points.findLast(p => p.live !== undefined);
  let live = counted ? counted.live - sum(deaths.filter(x => x.date > counted.date), x => x.mortality) - sum(crops.filter(x => x.date > counted.date), cropCount) : b.count - dead - harvested;
  if (!counted) estimated.push('জীবিত মাছ');
  const done = b.status === 'শেষ' || crops.some(x => x.kind === 'সম্পূর্ণ');
  live = done ? 0 : Math.max(0, live);
  const feed = sum(D.feedings.filter(x => x.batchId === b.id), x => x.kg);
  const biomass = live * last.weight / 1000, gain = biomass + harvestKg - b.count * b.weight / 1000;
  const lastDate = done && crops.length ? crops.map(x => x.date).sort().at(-1) : last.date, span = daysBetween(b.stockDate, last.date);
  return {
    points, dead, live, harvested, harvestKg, feed, biomass, gain, done, estimated, weight: last.weight, days: daysBetween(b.stockDate, done ? lastDate : today),
    fcr: feed > 0 && gain > 0 ? F.fcr(feed, gain) : null,
    survival: Math.min(100, F.pct(live + harvested, b.count)), mortality: F.pct(dead, b.count),
    adg: span > 0 ? (last.weight - b.weight) / span : null, sgr: span > 0 ? F.sgr(b.weight, last.weight, span) : null,
  };
}

/** Stock on hand. Feed used in the feeding record is taken off feed items kept in kg or grams. */
export function stock(D) {
  return D.inventory.map(item => {
    const moves = D.stockMoves.filter(x => x.itemId === item.id);
    const factor = { 'কেজি': 1, 'গ্রাম': 1000 }[item.unit] ?? 0;
    const fed = sum(D.feedings.filter(x => x.itemId === item.id), x => x.kg) * factor;
    const qty = sum(moves, x => (x.kind === 'ক্রয়' ? x.qty : -x.qty)) - fed;
    // Oldest purchase is used first, so only the lots that are still on hand can expire.
    let used = fed + sum(moves.filter(x => x.kind !== 'ক্রয়'), x => x.qty);
    const left = moves.filter(x => x.kind === 'ক্রয়').sort(byDate).filter(x => { const gone = Math.min(used, x.qty); used -= gone; return x.qty - gone > 1e-9; });
    const expiry = left.filter(x => x.expiry).map(x => x.expiry).sort()[0];
    return { item, qty: Math.round(qty * 1e6) / 1e6, expiry, spent: sum(moves.filter(x => x.kind === 'ক্রয়'), x => x.price), moves };
  });
}

export function finance(D, { farmId, pondId, batchId, from, to } = {}) {
  const keep = x => (!farmId || x.farmId === farmId) && (!pondId || x.pondId === pondId) && (!batchId || x.batchId === batchId) && inRange(x, from, to);
  const costs = D.expenses.filter(keep), sales = D.sales.filter(keep), by = {};
  for (const x of costs) by[x.category] = (by[x.category] ?? 0) + x.amount;
  const capital = sum(costs.filter(x => ['পুকুর খনন', 'যন্ত্রপাতি'].includes(x.category)), x => x.amount);
  const total = sum(costs, x => x.amount), revenue = sum(sales, x => x.kg * x.price), kg = sum(sales, x => x.kg);
  return { ...F.profit(revenue, total - capital, capital, kg), revenue, kg, by: Object.entries(by).sort((a, b) => b[1] - a[1]), costs, sales };
}

/** One row per egg batch, following it through hatching and nursing. */
export function hatchery(D) {
  return D.eggBatches.map(e => {
    const br = D.breedings.find(x => x.id === e.breedingId), hs = D.hatchBatches.filter(x => x.eggBatchId === e.id), fs = D.fryBatches.filter(x => hs.some(h => h.id === x.hatchBatchId));
    const hatchlings = sum(hs, x => x.hatchlings), fry = sum(fs, x => x.fry), fing = sum(fs, x => x.fingerlings);
    const cost = sum(hs, x => x.cost) + sum(fs, x => x.cost);
    return { egg: e, date: e.date, breeding: br, speciesId: br?.speciesId, eggs: e.eggs, hatchlings, fry, fing, cost,
      fert: e.fertilized === undefined ? null : F.pct(e.fertilized, e.eggs), hatch: hs.length && e.fertilized ? F.pct(hatchlings, e.fertilized) : null,
      frySurvival: fry && hatchlings ? F.pct(fry, hatchlings) : null, fingSurvival: fing && fry ? F.pct(fing, fry) : null, dead: sum(fs, x => x.transportDead) };
  }).sort(byDate);
}

export function broodReport(D) {
  const rows = hatchery(D), mean = v => { const x = v.filter(n => n !== null); return x.length ? sum(x, n => n) / x.length : null; };
  return D.broodstock.map(fish => {
    const own = D.breedings.filter(x => x.femaleId === fish.id || x.maleId === fish.id), r = rows.filter(x => own.some(o => o.id === x.breeding?.id));
    return { fish, breedings: own.length, eggs: fish.sex === 'স্ত্রী' ? sum(r, x => x.eggs) : null, fert: mean(r.map(x => x.fert)), hatch: mean(r.map(x => x.hatch)), last: own.map(x => x.date).sort().at(-1) };
  });
}

export const speciesIn = (D, pondId) => [...new Set(D.batches.filter(b => b.pondId === pondId && b.status === 'চলমান').map(b => b.speciesId))];

/** Un-ionised ammonia for a test that has all three readings. */
export const nh3 = t => (t.tan !== undefined && t.ph !== undefined && t.temp !== undefined ? t.tan * F.nh3Fraction(t.ph, t.temp) : undefined);

export function waterAlerts(D, test) {
  const ids = speciesIn(D, test.pondId), x = nh3(test);
  const out = assess(test, ids).filter(r => r.level !== 'ok').map(r => ({ level: r.soft ? 'warn' : 'bad', text: `${r.param.title} ${r.level === 'low' ? 'কম' : 'বেশি'}: ${bn(r.value)} ${r.param.unit} (${r.label}: ${r.text})`, to: !r.soft && r.param.urgent?.[r.level] ? `emergency/${r.param.urgent[r.level]}` : `water/${r.param.id}` }));
  const golda = ids.length > 0 && ids.every(i => i === 'golda');
  if (x !== undefined && x >= (golda ? 0.3 : 0.06)) out.unshift({ level: 'bad', text: `বিষাক্ত অ্যামোনিয়া ${bn(x, 3)} mg/L`, to: 'emergency/ammonia' });
  if (test.do !== undefined && test.do < 3) out.unshift({ level: 'bad', text: `অক্সিজেন খুব কম: ${bn(test.do)} mg/L`, to: 'emergency/low-oxygen' });
  return out.filter((a, i) => out.findIndex(b => b.to === a.to) === i);
}

export function alerts(D, today) {
  const out = [], pond = id => D.ponds.find(p => p.id === id)?.name ?? '';
  for (const p of D.ponds) {
    const t = D.waterTests.filter(x => x.pondId === p.id).sort(byDate).at(-1);
    if (t && daysBetween(t.date, today) <= 3) for (const a of waterAlerts(D, t)) out.push({ ...a, text: `${p.name}: ${a.text}` });
    const d = D.diary.filter(x => x.pondId === p.id && daysBetween(x.date, today) <= 1).sort(byDate).at(-1);
    if (d?.behaviour === 'পানির ওপরে খাবি খাচ্ছে') out.push({ level: 'bad', text: `${p.name}: মাছ খাবি খাচ্ছে`, to: 'emergency/gasping' });
  }
  for (const x of D.treatments) if (x.withdrawal && addDays(x.date, x.withdrawal) >= today) out.push({ level: 'bad', text: `${pond(x.pondId)}: ${bnDate(addDays(x.date, x.withdrawal))} পর্যন্ত আহরণ নিষেধ (${x.product})`, to: `r/treatments/${x.id}` });
  for (const s of stock(D)) {
    if (s.expiry && s.expiry < today) out.push({ level: 'bad', text: `${s.item.name}: মেয়াদ শেষ`, to: `r/inventory/${s.item.id}` });
    else if (s.expiry && daysBetween(today, s.expiry) <= 30) out.push({ level: 'warn', text: `${s.item.name}: ${bn(daysBetween(today, s.expiry))} দিনে মেয়াদ শেষ`, to: `r/inventory/${s.item.id}` });
    if (s.qty < 0) out.push({ level: 'warn', text: `${s.item.name}: ক্রয়ের চেয়ে ব্যবহার বেশি লেখা আছে`, to: `r/inventory/${s.item.id}` });
    else if (s.item.minStock !== undefined && s.qty <= s.item.minStock) out.push({ level: 'warn', text: `${s.item.name}: মজুদ কম (${bn(s.qty)} ${s.item.unit})`, to: `r/inventory/${s.item.id}` });
  }
  for (const n of D.notifications) if (n.done === 'বাকি' && n.date <= today) out.push({ level: 'todo', text: n.title, to: `r/notifications/${n.id}` });
  return out;
}

/** Totals for one pond (or all) between two dates. */
export function period(D, pondId, from, to) {
  const f = s => D[s].filter(x => (!pondId || x.pondId === pondId) && inRange(x, from, to)), tests = f('waterTests');
  const avg = k => { const v = tests.map(x => x[k]).filter(x => x !== undefined); return v.length ? sum(v, x => x) / v.length : null; };
  return { feed: sum(f('feedings'), x => x.kg), dead: sum(f('diary'), x => x.mortality), harvest: sum(f('harvests'), x => x.kg), exchanges: f('diary').filter(x => x.exchange > 0).length, tests: tests.length, treatments: f('treatments').length, entries: f('diary').length, water: WATER.filter(p => p.field && avg(p.field) !== null).map(p => ({ param: p, value: avg(p.field) })) };
}
