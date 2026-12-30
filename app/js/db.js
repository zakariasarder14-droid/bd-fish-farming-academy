// IndexedDB access. All writes are validated against schema.js.
import { SCHEMA, STORES, RELATIONS, validate, digits } from './schema.js';

const VERSION = 1;
let NAME = 'fish-academy';
let conn;

/** Tests use their own database so they never touch farm records. */
export function useDatabase(name) { conn?.then(c => c.close()); conn = undefined; NAME = name; }

function open() {
  conn ??= new Promise((ok, no) => {
    const q = indexedDB.open(NAME, VERSION);
    q.onupgradeneeded = () => {
      for (const st of STORES) {
        if (q.result.objectStoreNames.contains(st)) continue;
        const os = q.result.createObjectStore(st, { keyPath: 'id' });
        for (const [child, field] of RELATIONS) if (child === st) os.createIndex(field, field);
      }
    };
    q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); conn = undefined; }; ok(q.result); };
    q.onerror = () => { conn = undefined; no(q.error); };
    q.onblocked = () => no(new Error('অন্য ট্যাবে অ্যাপ খোলা আছে। সেটি বন্ধ করে আবার চেষ্টা করুন।'));
  });
  return conn;
}

const wait = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const finish = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => no(tx.error ?? new Error('সংরক্ষণ বাতিল হয়েছে')); });

export function newId() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}

export async function all(store) { return wait((await open()).transaction(store).objectStore(store).getAll()); }
export async function get(store, id) { return id ? wait((await open()).transaction(store).objectStore(store).get(id)) : undefined; }

export class ValidationError extends Error {
  constructor(fields) { super(Object.values(fields)[0]); this.fields = fields; }
}

/** Rules that need a second record. */
async function crossCheck(store, rec) {
  const errors = {};
  if (['feedings', 'samplings', 'harvests'].includes(store) && rec.batchId && rec.date) { const b = await get('batches', rec.batchId); if (b && rec.date < b.stockDate) errors.date = 'ব্যাচের মজুদের তারিখের আগের তারিখ দেওয়া যাবে না'; }
  if (store === 'feedings' && rec.itemId) { const x = await get('inventory', rec.itemId); if (x && !['কেজি', 'গ্রাম'].includes(x.unit)) errors.itemId = `এই পণ্যের একক “${x.unit}”, তাই কেজি হিসাবে কমানো যাবে না। কেজি বা গ্রামে রাখা পণ্য বেছে নিন।`; }
  if (rec.batchId && rec.pondId) { const b = await get('batches', rec.batchId); if (b && b.pondId !== rec.pondId) errors.batchId = 'এই ব্যাচটি বেছে নেওয়া পুকুরে নেই'; }
  if (rec.farmId && rec.pondId) { const p = await get('ponds', rec.pondId); if (p && p.farmId !== rec.farmId) errors.pondId = 'এই পুকুরটি বেছে নেওয়া খামারের নয়'; }
  for (const [key, sex] of [['femaleId', 'স্ত্রী'], ['maleId', 'পুরুষ']]) if (rec[key]) { const f = await get('broodstock', rec[key]); if (f && f.sex !== sex) errors[key] = `এই মাছটি ${sex} হিসেবে লেখা নেই`; }
  return errors;
}

export async function put(store, rec) {
  const errors = { ...validate(store, rec), ...(await crossCheck(store, rec)) };
  for (const [child, field, parent] of RELATIONS) {
    if (child === store && rec[field] && !(await get(parent, rec[field]))) errors[field] = 'সংযুক্ত রেকর্ডটি আর নেই';
  }
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const now = new Date().toISOString();
  const row = { ...rec, id: rec.id || newId(), createdAt: rec.createdAt || now, updatedAt: now };
  const tx = (await open()).transaction(store, 'readwrite');
  tx.objectStore(store).put(row);
  await finish(tx);
  return row;
}

/** Records in other stores that point at this one. */
export async function dependents(store, id) {
  const found = [];
  for (const [child, field, parent] of RELATIONS) {
    if (parent !== store) continue;
    const db = await open();
    const count = await wait(db.transaction(child).objectStore(child).index(field).count(id));
    if (count) found.push({ store: child, label: SCHEMA[child].label, count });
  }
  return found;
}

export async function remove(store, id) {
  const deps = await dependents(store, id);
  if (deps.length) throw new Error(`আগে এগুলো মুছুন বা বদলান: ${deps.map(x => `${x.label} (${digits(x.count)})`).join(', ')}`);
  const tx = (await open()).transaction(store, 'readwrite');
  tx.objectStore(store).delete(id);
  await finish(tx);
}

export async function exportAll() {
  const data = {};
  for (const st of STORES) data[st] = await all(st);
  return { app: 'bd-fish-academy', version: VERSION, exportedAt: new Date().toISOString(), data };
}

/** Checks a backup without writing. Returns { counts, problems }. */
export function inspectBackup(b) {
  if (!b || b.app !== 'bd-fish-academy' || !b.data || typeof b.data !== 'object') throw new Error('এটি এই অ্যাপের ব্যাকআপ ফাইল নয়।');
  if (b.version > VERSION) throw new Error('ব্যাকআপটি অ্যাপের নতুন সংস্করণের। আগে অ্যাপ হালনাগাদ করুন।');
  if (STORES.some(st => b.data[st] !== undefined && !Array.isArray(b.data[st]))) throw new Error('ব্যাকআপ ফাইলটি নষ্ট।');
  const counts = {}, problems = [];
  const ids = Object.fromEntries(STORES.map(st => [st, new Set((b.data[st] ?? []).map(x => x?.id))]));
  for (const st of STORES) {
    const rows = b.data[st] ?? [];
    counts[st] = rows.length;
    for (const row of rows) {
      const errs = row && typeof row.id === 'string' ? Object.values(validate(st, row)) : ['আইডি নেই'];
      for (const [child, field, parent] of RELATIONS) if (child === st && row?.[field] && !ids[parent].has(row[field])) errs.push('সংযুক্ত রেকর্ড নেই');
      if (errs.length) problems.push(`${SCHEMA[st].label}: ${errs[0]}`);
    }
  }
  return { counts, problems, total: Object.values(counts).reduce((x, y) => x + y, 0) };
}

/** Replaces all records in one transaction: either everything is restored or nothing changes. */
export async function restore(b) {
  const { problems } = inspectBackup(b);
  if (problems.length) throw new Error(`ব্যাকআপে ${digits(problems.length)}টি সমস্যা আছে। প্রথমটি: ${problems[0]}`);
  const tx = (await open()).transaction(STORES, 'readwrite');
  for (const st of STORES) {
    const os = tx.objectStore(st);
    os.clear();
    for (const row of b.data[st] ?? []) os.put(row);
  }
  await finish(tx);
}

export function toCSV(headers, rows) {
  const cell = v => {
    let x = v === undefined || v === null ? '' : String(v);
    if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(x)) x = `'${x}`; // stops a spreadsheet from running it as a formula
    return /[",\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;
  };
  return '\ufeff' + [headers, ...rows].map(line => line.map(cell).join(',')).join('\r\n');
}
