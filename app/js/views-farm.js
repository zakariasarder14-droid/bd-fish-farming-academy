// Screens that read and write farm records: calculators, ponds, record forms, business, reports, settings.
import { html, today, bnDate, money, toast, ask, download, badge, refList, warn, links, empty, back, phone } from './ui.js';
import { bn, parseNum, convert, UNITS, CALC, CALCS, CALC_GROUPS, runCalc } from './calc.js';
import { SCHEMA, STORES } from './schema.js';
import * as DB from './db.js';
import { snapshot, batchStats, stock, finance, period, waterAlerts, nh3, speciesIn, sum, byDate, addDays, inRange } from './farm.js';
import { REPORTS } from './reports.js';
import { lineChart, barChart } from './chart.js';
import { SPECIES, SPECIES_BY_ID, CATEGORIES } from '../data/species.js';
import { INGREDIENTS, feedRate } from '../data/feed.js';
import { WATER } from '../data/water.js';

const missing = () => ({ title: 'পাওয়া যায়নি', body: html`<h1>পাতাটি পাওয়া যায়নি</h1>${empty('রেকর্ডটি মুছে ফেলা হয়ে থাকতে পারে।', '', 'হোমে যান')}` });
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v);
const showCell = v => (typeof v === 'number' ? bn(v) : isDate(v) ? bnDate(v) : v === null || v === undefined || v === '' ? '—' : v);

/* ---------- calculators ---------- */
export async function calcs() {
  return { title: 'ক্যালকুলেটর', body: html`<h1>ক্যালকুলেটর</h1><p>${bn(CALCS.length)}টি হিসাব। প্রতিটিতে সূত্র, উদাহরণ ও উৎস আছে। ইন্টারনেট লাগে না।</p>${Object.entries(CALC_GROUPS).map(([k, l]) => html`<section><h2>${l}</h2>${links(CALCS.filter(c => c.group === k).map(c => ({ to: `calc/${c.id}`, title: c.title, text: c.use })))}</section>`)}<p class="row"><a class="btn ghost" href="#/r/calcs">সংরক্ষিত হিসাব</a></p>` };
}

export async function calc([id], q) {
  const c = CALC[id]; if (!c) return missing();
  const own = (await DB.all('ingredients')).map(x => ({ ...x, id: `my-${x.id}` })), pool = [...INGREDIENTS, ...own];
  const review = c.risk && (await DB.all('reviews')).filter(r => r.contentId === `calc/${id}`).at(-1);
  const mixRow = (m = {}) => html`<div class="mixrow"><label><span>উপাদান</span><select data-m="id"><option value="">বেছে নিন</option>${pool.map(x => html`<option value="${x.id}" ${x.id === m.id ? html`selected` : ''}>${x.name}, আমিষ ${bn(x.cp)}%</option>`)}</select></label><label><span>হার (%)</span><input data-m="pct" inputmode="decimal" value="${m.pct ?? ''}"></label><label><span>দাম (টাকা/কেজি)</span><input data-m="price" inputmode="decimal" value="${m.price ?? ''}"></label><button type="button" class="btn ghost" data-drop>বাদ দিন</button></div>`;
  const field = x => {
    if (x.type === 'mix') return html`<fieldset id="mix"><legend>${x.label}</legend><div id="rows">${mixRow()}${mixRow()}</div><button type="button" class="btn ghost" id="addmix">আরেকটি উপাদান</button> <output id="mixsum"></output></fieldset>`;
    if (x.type === 'select') return html`<label class="field"><span>${x.label}</span><select name="${x.key}">${x.options.map(o => html`<option ${q.get(x.key) === o ? html`selected` : ''}>${o}</option>`)}</select><em class="err" id="e-${x.key}"></em></label>`;
    return html`<div class="field"><label for="i-${x.key}">${x.label}${x.optional && html` <span class="muted">(না দিলেও চলে)</span>`}</label><div class="unitrow"><input id="i-${x.key}" name="${x.key}" inputmode="decimal" autocomplete="off" value="${q.get(x.key) ?? ''}" aria-describedby="e-${x.key}">${x.units ? html`<select name="u-${x.key}" aria-label="${x.label}, একক">${Object.keys(UNITS[x.units]).map(u => html`<option ${u === x.base ? html`selected` : ''}>${u}</option>`)}</select>` : html`<span class="unit">${x.unit}</span>`}</div>${x.help && html`<small>${x.help}</small>`}<em class="err" id="e-${x.key}"></em></div>`;
  };
  return { title: c.title, body: html`${back('calc', 'সব ক্যালকুলেটর')}<h1>${c.title}</h1><p>${c.use}</p>${badge(c.refs)}${c.risk && html`<aside class="review ${review?.verdict === 'সঠিক' ? 'good' : ''}"><b>বিশেষজ্ঞ পর্যালোচনা:</b> ${review ? `${review.verdict}। ${review.reviewer}, ${review.position}` : 'বাকি। প্রয়োগের আগে মৎস্য কর্মকর্তাকে দেখান।'} <a href="#/edit/reviews/new?contentId=calc/${id}">পর্যালোচনা লিখুন</a></aside>`}${c.risk && c.warnings.map(warn)}
    <form id="cf" novalidate>${c.inputs.map(field)}<p class="row"><button class="btn">হিসাব করুন</button><button type="button" class="btn ghost" id="eg">উদাহরণ বসান</button><button type="reset" class="btn ghost">মুছুন</button></p></form><div id="result" role="status"></div>
    <section><h2>সূত্র</h2><p class="formula">${c.formula}</p></section><section><h2>ফলের মানে</h2><p>${c.meaning}</p></section>${!c.risk && c.warnings.map(warn)}${refList(c.refs)}`,
    after(root) {
      const form = root.querySelector('#cf'), res = root.querySelector('#result'), el = k => form.querySelector(`[name="${k}"]`); // not form.elements[k]: an input called "length" would clash
      const mix = () => [...form.querySelectorAll('.mixrow')].map(r => { const g = k => r.querySelector(`[data-m=${k}]`).value; return { ...pool.find(x => x.id === g('id')), id: g('id'), pct: parseNum(g('pct')), price: parseNum(g('price')) }; }).filter(r => r.id || r.pct !== undefined);
      const mixSum = () => { const o = root.querySelector('#mixsum'); if (o) o.textContent = `যোগফল: ${bn(sum(mix(), x => x.pct))}%`; };
      const read = () => Object.fromEntries(c.inputs.map(x => {
        if (x.type === 'mix') { const m = mix(); if (m.some(r => !r.id || !(r.pct >= 0) || Number.isNaN(r.price))) throw new Error('প্রতিটি উপাদান, তার হার ও দাম ঠিক করে লিখুন'); return [x.key, m]; }
        const raw = el(x.key).value; if (x.type === 'select') return [x.key, raw];
        const n = parseNum(raw); return [x.key, x.units && Number.isFinite(n) ? convert(x.units, n, el(`u-${x.key}`).value, x.base) : n];
      }));
      const run = async e => {
        e?.preventDefault(); form.querySelectorAll('.err').forEach(x => { x.textContent = ''; }); form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
        let v, r;
        try { v = read(); r = runCalc(id, v); } catch (x) {
          for (const [k, m] of Object.entries(x.fields ?? {})) { root.querySelector(`#e-${k}`).textContent = m; el(k)?.setAttribute('aria-invalid', 'true'); }
          res.innerHTML = html`<p class="warn">${x.message}</p>`; form.querySelector('[aria-invalid]')?.focus(); return;
        }
        const text = o => `${bn(o.value, o.digits)}${o.high !== undefined ? `–${bn(o.high, o.digits)}` : ''} ${o.unit}`, [main, ...rest] = r.out;
        res.innerHTML = html`<section class="result"><h2>ফলাফল</h2><p class="big"><span>${main.label}</span> <b>${text(main)}</b></p>${rest.length ? html`<dl class="facts">${rest.map(o => html`<div><dt>${o.label}</dt><dd>${text(o)}</dd></div>`)}</dl>` : ''}${r.warn.map(w => html`<p class="note">${w}</p>`)}<h3>কীভাবে হলো</h3><ol>${r.steps.map(s => html`<li>${s}</li>`)}</ol><p class="row"><button class="btn" id="keep">হিসাব সংরক্ষণ করুন</button>${id === 'formula' && html`<button class="btn ghost" id="keepf">ফর্মুলা হিসেবে রাখুন</button>`}</p></section>`;
        res.querySelector('#keep').onclick = async ev => { ev.target.disabled = true; await DB.put('calcs', { date: today(), calc: id, title: `${c.title}: ${text(main)}`, summary: r.out.map(o => `${o.label}: ${text(o)}`).join('\n') }); toast('হিসাব সংরক্ষিত হয়েছে'); };
        const kf = res.querySelector('#keepf'); if (kf) kf.onclick = async () => { const f = await DB.put('formulas', { name: `ফর্মুলা ${bnDate(today())}`, batchKg: v.batch, mix: v.mix.map(m => `${m.name}: ${bn(m.pct)}%`).join('\n'), protein: Math.round(r.extra.protein * 100) / 100, ...(r.extra.cost && { costKg: Math.round(r.extra.cost * 100) / 100 }), status: 'শিক্ষামূলক অনুমান' }); location.hash = `#/edit/formulas/${f.id}`; };
        if (e) res.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
      form.addEventListener('submit', run); form.addEventListener('input', mixSum); mixSum();
      form.addEventListener('reset', () => { res.innerHTML = ''; });
      form.addEventListener('click', e => { if (e.target.dataset.drop !== undefined) { e.target.closest('.mixrow').remove(); mixSum(); } });
      root.querySelector('#addmix')?.addEventListener('click', () => root.querySelector('#rows').insertAdjacentHTML('beforeend', String(mixRow())));
      root.querySelector('#eg').onclick = () => { for (const x of c.inputs) { const v = c.example[x.key]; if (x.type === 'mix') root.querySelector('#rows').innerHTML = html`${v.map(mixRow)}`; else { el(x.key).value = v ?? ''; if (x.units) el(`u-${x.key}`).value = x.base; } } mixSum(); run(); };
      const nums = c.inputs.filter(x => x.type === 'number'); if (nums.some(x => q.get(x.key)) && nums.every(x => x.optional || q.get(x.key))) run(); // a half-filled link waits for the user
    } };
}

/* ---------- names and labels ---------- */
const L = { species: id => SPECIES_BY_ID[id]?.bn ?? '', date: bnDate };
export function titleOf(store, x, D) {
  const S = SCHEMA[store]; if (S.title) return S.title(x, L);
  return x.name ?? x.title ?? x.generic ?? x.product ?? x.organism ?? [x.category ?? x.kind, bnDate(x.date), D?.ponds.find(p => p.id === x.pondId)?.name].filter(Boolean).join(', ');
}
function fieldText(f, x, D) {
  const v = x[f.key]; if (v === undefined || v === '') return null;
  if (f.type === 'ref') { const r = D[f.ref].find(y => y.id === v); return r ? html`<a href="#/${f.ref === 'ponds' ? 'pond' : `r/${f.ref}`}/${v}">${titleOf(f.ref, r, D)}</a>` : 'মুছে ফেলা রেকর্ড'; }
  if (f.type === 'species') return html`<a href="#/species/${v}">${L.species(v)}</a>`;
  if (f.type === 'photo') return html`<img class="photo" src="${v}" alt="সংযুক্ত ছবি">`;
  if (f.type === 'date') return bnDate(v);
  return f.type === 'number' ? `${bn(v)} ${f.unit ?? ''}` : String(v);
}

/* ---------- record list, detail, form ---------- */
export async function records([store, id]) {
  const S = SCHEMA[store]; if (!S || S.hidden) return missing();
  const D = await snapshot();
  if (id) return detail(store, id, D);
  const rows = D[store].sort((a, b) => -byDate({ ...a, date: a.date ?? a.stockDate }, { ...b, date: b.date ?? b.stockDate })), sub = x => S.fields.filter(f => !['photo', 'textarea'].includes(f.type) && x[f.key] !== undefined && f.key !== 'name').slice(0, 5).map(f => (f.type === 'ref' ? titleOf(f.ref, D[f.ref].find(y => y.id === x[f.key]) ?? {}, D) : f.type === 'species' ? L.species(x[f.key]) : f.type === 'date' ? bnDate(x[f.key]) : f.type === 'number' ? `${f.label} ${bn(x[f.key])} ${f.unit ?? ''}` : x[f.key])).filter(Boolean).join(', ');
  const charts = store === 'biofloc' ? [['floc', 'ফ্লক ভলিউম', 'mL/L'], ['tss', 'টিএসএস', 'mg/L']].map(([k, t, u]) => lineChart(t, rows.filter(x => x[k] !== undefined).reverse().map(x => ({ label: bnDate(x.date), value: x[k], x: Date.parse(x.date) })), u)) : '';
  return { title: S.label, body: html`<h1>${S.label}</h1><p class="row">${!S.readOnly && html`<a class="btn" href="#/edit/${store}/new">নতুন যোগ করুন</a>`}${rows.length ? html`<button class="btn ghost" id="csv">CSV নামান</button>` : ''}</p>${charts}
    ${rows.length ? html`${rows.length > 8 && html`<label class="field"><span>খুঁজুন</span><input type="search" id="filter"></label>`}<ul class="links" id="list">${rows.map(x => html`<li><a href="#/${store === 'ponds' ? 'pond' : `r/${store}`}/${x.id}"><b>${titleOf(store, x, D)}</b><span>${sub(x)}</span></a></li>`)}</ul>` : empty(`এখনও কোনো রেকর্ড নেই।`, S.readOnly ? 'calc' : `edit/${store}/new`, S.readOnly ? 'হিসাব করুন' : 'প্রথমটি যোগ করুন')}`,
    after(root) {
      root.querySelector('#filter')?.addEventListener('input', e => { const v = e.target.value.trim().toLowerCase(); for (const li of root.querySelectorAll('#list li')) li.hidden = !li.textContent.toLowerCase().includes(v); });
      root.querySelector('#csv')?.addEventListener('click', () => { const fs = S.fields.filter(f => f.type !== 'photo'); download(`${store}-${today()}.csv`, DB.toCSV(fs.map(f => f.label + (f.unit ? ` (${f.unit})` : '')), rows.map(x => fs.map(f => (f.type === 'ref' ? (x[f.key] ? titleOf(f.ref, D[f.ref].find(y => y.id === x[f.key]) ?? {}, D) : '') : f.type === 'species' ? L.species(x[f.key]) : x[f.key])))), 'text/csv;charset=utf-8'); });
    } };
}

async function detail(store, id, D) {
  const S = SCHEMA[store], x = D[store].find(r => r.id === id); if (!x) return missing();
  let extra = '';
  if (store === 'batches') {
    const s = batchStats(D, x, today()), fin = finance(D, { batchId: id });
    extra = html`<section><h2>এখনকার অবস্থা</h2><dl class="facts">${[['দিন', bn(s.days, 0)], ['গড় ওজন', `${bn(s.weight)} গ্রাম`], ['জীবিত মাছ', `${bn(s.live, 0)} টি`], ['বায়োমাস', `${bn(s.biomass)} কেজি`], ['মোট খাদ্য', `${bn(s.feed)} কেজি`], ['FCR', bn(s.fcr)], ['বেঁচে থাকার হার', `${bn(s.survival, 1)}%`], ['লেখা মৃত্যু', `${bn(s.dead, 0)} টি`], ['দৈনিক বৃদ্ধি', s.adg === null ? '—' : `${bn(s.adg)} গ্রাম`], ['SGR', s.sgr === null ? '—' : `${bn(s.sgr)}%/দিন`], ['আহরণ', `${bn(s.harvestKg)} কেজি`], ['নিট লাভ (এই ব্যাচে লেখা)', money(fin.net)]].map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>${s.estimated.length ? html`<p class="muted">অনুমান: ${s.estimated.join(', ')}। নমুনা ওজনের সময় জীবিত মাছ লিখলে হিসাব ভালো হয়।</p>` : ''}</section>${lineChart('গড় ওজন', s.points.map(p => ({ label: bnDate(p.date), value: p.weight, x: Date.parse(p.date) })), 'গ্রাম')}${s.points.some(p => p.length) ? lineChart('গড় দৈর্ঘ্য', s.points.filter(p => p.length).map(p => ({ label: bnDate(p.date), value: p.length, x: Date.parse(p.date) })), 'সেমি') : ''}${feedToday(x, s, D)}<p class="row"><a class="btn" href="#/edit/samplings/new?pondId=${x.pondId}&batchId=${id}">নমুনা ওজন লিখুন</a>${!s.done && s.adg > 0 && html`<a class="btn ghost" href="#/calc/harvest?count=${Math.max(1, Math.round(s.live))}&survival=100&weight=${s.weight.toFixed(2)}&gain=${s.adg.toFixed(3)}">আহরণের পূর্বাভাস</a>`}</p>${!s.done && !(s.adg > 0) && html`<p class="muted">নমুনা ওজন লিখলে আহরণের পূর্বাভাস দেখা যাবে।</p>`}`;
  }
  if (store === 'inventory') { const s = stock(D).find(r => r.item.id === id); extra = html`<section><h2>মজুদ</h2><p class="big"><b>${bn(s.qty)} ${x.unit}</b></p>${s.expiry && html`<p>আগে শেষ হবে: ${bnDate(s.expiry)}</p>`}<p class="row"><a class="btn" href="#/edit/stockMoves/new?itemId=${id}">ক্রয় বা ব্যবহার লিখুন</a></p>${s.moves.length ? html`<h3>ইতিহাস</h3><table class="data"><tbody>${s.moves.sort((a, b) => -byDate(a, b)).map(m => html`<tr><td><a href="#/r/stockMoves/${m.id}">${bnDate(m.date)}</a></td><td>${m.kind}</td><td class="n">${bn(m.qty)} ${x.unit}</td><td class="n">${m.price ? money(m.price) : ''}</td></tr>`)}</tbody></table>` : ''}</section>`; }
  if (store === 'breedings') extra = html`<p class="row"><a class="btn" href="#/edit/eggBatches/new?breedingId=${id}">ডিমের ব্যাচ যোগ করুন</a></p>`;
  if (store === 'eggBatches') extra = html`<p class="row"><a class="btn" href="#/edit/hatchBatches/new?eggBatchId=${id}">হ্যাচিং ব্যাচ যোগ করুন</a></p>`;
  if (store === 'hatchBatches') extra = html`<p class="row"><a class="btn" href="#/edit/fryBatches/new?hatchBatchId=${id}">পোনার ব্যাচ যোগ করুন</a></p>`;
  if (store === 'waterTests') { const a = waterAlerts(D, x), n = nh3(x); extra = html`<section><h2>পরীক্ষার মানে</h2>${n !== undefined && html`<p>বিষাক্ত অ্যামোনিয়া (NH₃): ${bn(n, 3)} mg/L</p>`}${a.length ? html`<ul class="alerts">${a.map(r => html`<li class="${r.level}"><a href="#/${r.to}">${r.text}</a></li>`)}</ul>` : html`<p>${speciesIn(D, x.pondId).length ? 'এই পুকুরের প্রজাতির প্রকাশিত সীমার মধ্যে আছে, অথবা মাপা মানের জন্য প্রকাশিত সীমা নেই।' : 'পুকুরে চলমান ব্যাচ নেই, তাই প্রজাতির সীমার সঙ্গে মেলানো যায়নি।'}</p>`}</section>`; }
  return { title: titleOf(store, x, D), body: html`${back(store === 'reviews' ? 'reviews' : `r/${store}`, S.label)}<h1>${titleOf(store, x, D)}</h1>${extra}<dl class="facts">${S.fields.map(f => [f.label, fieldText(f, x, D)]).filter(r => r[1] !== null).map(([a, b]) => html`<div><dt>${a}</dt><dd class="pre">${b}</dd></div>`)}</dl><p class="row">${!S.readOnly && html`<a class="btn ghost" href="#/edit/${store}/${id}">বদলান</a>`}<button class="btn danger" id="del">মুছুন</button></p>`,
    after: root => { root.querySelector('#del').onclick = () => erase(store, id, titleOf(store, x, D)); } };
}
async function erase(store, id, name) {
  if (!(await ask('রেকর্ড মুছবেন?', `“${name}” চিরতরে মুছে যাবে। ব্যাকআপ না থাকলে ফেরানো যাবে না।`, 'মুছুন', true))) return;
  try { await DB.remove(store, id); toast('মুছে ফেলা হয়েছে'); location.hash = store === 'ponds' ? '#/ponds' : `#/r/${store}`; } catch (e) { toast(e.message, true); }
}
function feedToday(b, s, D) {
  const r = feedRate(b.speciesId, s.weight);
  if (s.done || !s.live) return '';
  if (!r) return html`<section><h2>আজকের খাদ্য</h2><p>${L.species(b.speciesId)} মাছের এই ওজনের যাচাই করা হার নেই। প্যাকেটের হার দিয়ে <a href="#/calc/feed-day">হিসাব করুন</a>।</p></section>`;
  const [, , lo, hi] = r.row, need = s.biomass * (lo + hi) / 200, have = sum(stock(D).filter(x => x.item.category === 'খাদ্য' && x.qty > 0), x => x.qty * ({ 'কেজি': 1, 'গ্রাম': 0.001 }[x.item.unit] ?? 0));
  return html`<section><h2>আজকের খাদ্য (অনুমান)</h2><p class="big"><b>${bn(s.biomass * lo / 100)}${hi > lo ? `–${bn(s.biomass * hi / 100)}` : ''} কেজি</b></p><p>${r.table.meals} হার ${bn(lo)}${hi > lo ? `–${bn(hi)}` : ''}%, ${r.table.label}। মেঘলা দিনে বা মাছ খাবি খেলে কমান।</p>${have > 0 && need > 0 && html`<p>মজুদে খাদ্য ${bn(have)} কেজি। শুধু এই ব্যাচকে দিলে আজকের হারে প্রায় ${bn(Math.floor(have / need), 0)} দিন চলবে।</p>`}</section>`;
}

const photoText = file => new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(file); im.onload = () => { const k = Math.min(1, 1024 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.8)); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('ছবিটি খোলা যায়নি')); }; im.src = u; });

export async function edit([store, id], q) {
  const S = SCHEMA[store]; if (!S || S.readOnly || store === 'progress' || !id) return missing();
  const D = await snapshot(), old = id === 'new' ? null : D[store].find(r => r.id === id); if (id !== 'new' && !old) return missing();
  const need = S.fields.find(f => f.type === 'ref' && f.required && !D[f.ref].length);
  if (need) return { title: S.label, body: html`${back(store === 'reviews' ? 'reviews' : `r/${store}`, S.label)}<h1>${S.label}</h1>${empty(`আগে ${SCHEMA[need.ref].label} যোগ করতে হবে।`, `edit/${need.ref}/new`, `${SCHEMA[need.ref].label} যোগ করুন`)}` };
  const val = f => old?.[f.key] ?? q.get(f.key) ?? (id === 'new' ? f.default ?? (f.type === 'date' && f.required ? today() : f.type === 'ref' && f.required && D[f.ref].length === 1 ? D[f.ref][0].id : '') : '');
  const opt = (v, t, cur, x = '') => html`<option value="${v}" ${String(v) === String(cur) ? html`selected` : ''} ${x}>${t}</option>`;
  const input = f => {
    const v = val(f), a = html`name="${f.key}" id="f-${f.key}" aria-describedby="e-${f.key}"`;
    if (f.type === 'textarea') return html`<textarea ${a} rows="3">${v}</textarea>`;
    if (f.type === 'select') return html`<select ${a}>${!f.default && opt('', 'বেছে নিন', v)}${f.options.map(o => opt(o, o, v))}</select>`;
    if (f.type === 'species') return html`<select ${a}><option value="">বেছে নিন</option>${Object.entries(CATEGORIES).filter(([k]) => k !== 'banned').map(([k, l]) => html`<optgroup label="${l}">${SPECIES.filter(s => s.group === k).map(s => opt(s.id, s.bn, v))}</optgroup>`)}</select>`;
    if (f.type === 'ref') return html`<select ${a}><option value="">বেছে নিন</option>${D[f.ref].filter(r => (f.key !== 'femaleId' || r.sex === 'স্ত্রী') && (f.key !== 'maleId' || r.sex === 'পুরুষ')).map(r => opt(r.id, titleOf(f.ref, r, D) + (f.ref === 'batches' ? `, ${D.ponds.find(p => p.id === r.pondId)?.name ?? ''}` : ''), v))}</select>`;
    if (f.type === 'photo') return html`${v && html`<img class="photo" src="${v}" alt="আগের ছবি">`}<input type="file" accept="image/*" ${a}>`;
    if (f.type === 'number') return html`<div class="unitrow"><input ${a} inputmode="decimal" autocomplete="off" value="${v}"><span class="unit">${f.unit}</span></div>`;
    return html`<input type="${f.type}" ${a} value="${v}">`;
  };
  return { title: S.label, body: html`${back(store === 'reviews' ? 'reviews' : `r/${store}`, S.label)}<h1>${S.label}: ${old ? 'বদলান' : 'নতুন'}</h1><form id="ef" novalidate>${S.fields.map(f => html`<div class="field"><label for="f-${f.key}">${f.label}${f.required && html` <span class="req">*</span>`}</label>${input(f)}${f.help && html`<small>${f.help}</small>`}<em class="err" id="e-${f.key}"></em></div>`)}<p class="muted">* চিহ্নিত ঘর দিতেই হবে।</p><p class="row"><button class="btn">সংরক্ষণ করুন</button><button type="button" class="btn ghost" id="cancel">বাতিল</button></p></form>`,
    after(root) {
      const form = root.querySelector('#ef'), el = k => form.querySelector(`[name="${k}"]`); // not form.elements[k]: a field called "length" would clash
      const pondOf = () => { const b = el('batchId'), p = el('pondId'); if (!b || !p) return; for (const o of b.options) { const r = D.batches.find(x => x.id === o.value); o.hidden = Boolean(r && p.value && r.pondId !== p.value); } if (b.selectedOptions[0]?.hidden) b.value = ''; const open = [...b.options].filter(o => o.value && !o.hidden); if (!old && !b.value && p.value && open.length === 1) b.value = open[0].value; };
      const farmOf = () => { const f = el('farmId'), p = el('pondId'); if (!f || !p) return; const r = D.ponds.find(x => x.id === p.value); if (r) f.value = r.farmId; };
      form.addEventListener('change', e => { if (e.target.name === 'batchId') { const b = D.batches.find(x => x.id === e.target.value); if (b && el('pondId')) el('pondId').value = b.pondId; farmOf(); } if (e.target.name === 'pondId') { pondOf(); farmOf(); } });
      pondOf(); farmOf();
      root.querySelector('#cancel').onclick = () => history.back();
      form.addEventListener('submit', async e => {
        e.preventDefault(); const btn = form.querySelector('.btn'); btn.disabled = true;
        form.querySelectorAll('.err').forEach(x => { x.textContent = ''; }); form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
        try {
          const rec = old ? { id: old.id, createdAt: old.createdAt } : {};
          for (const f of S.fields) {
            if (f.type === 'photo') { const file = el(f.key).files[0]; const p = file ? await photoText(file) : old?.[f.key]; if (p) rec[f.key] = p; continue; }
            const raw = el(f.key).value.trim(), v = f.type === 'number' ? parseNum(raw) : raw || undefined; if (v !== undefined) rec[f.key] = v;
          }
          const row = await DB.put(store, rec); toast('সংরক্ষিত হয়েছে'); navigator.storage?.persist?.();
          location.hash = store === 'reviews' ? '#/reviews' : store === 'ponds' ? `#/pond/${row.id}` : store === 'farms' && !old && !D.ponds.length ? `#/edit/ponds/new?farmId=${row.id}` : `#/r/${store}/${row.id}`;
        } catch (x) {
          for (const [k, m] of Object.entries(x.fields ?? {})) { root.querySelector(`#e-${k}`).textContent = m; el(k)?.setAttribute('aria-invalid', 'true'); }
          form.querySelector('[aria-invalid]')?.focus(); toast(x.fields ? 'লাল লেখা ঘরগুলো ঠিক করুন' : `সংরক্ষণ হয়নি: ${x.message}`, true); btn.disabled = false;
        }
      });
    } };
}

/* ---------- pond diary ---------- */
export async function ponds() {
  const D = await snapshot();
  return { title: 'পুকুর ডায়েরি', body: html`<h1>পুকুর ডায়েরি</h1><p class="row"><a class="btn" href="#/edit/diary/new">আজকের ডায়েরি লিখুন</a><a class="btn ghost" href="#/edit/${D.farms.length ? 'ponds' : 'farms'}/new">${D.farms.length ? 'পুকুর যোগ করুন' : 'খামার যোগ করুন'}</a></p>
    ${D.farms.map(f => { const ps = D.ponds.filter(p => p.farmId === f.id); return html`<section><h2><a href="#/r/farms/${f.id}">${f.name}</a></h2>${ps.length ? links(ps.map(p => { const bs = D.batches.filter(b => b.pondId === p.id && b.status === 'চলমান'); return { to: `pond/${p.id}`, title: p.name, text: `${p.kind}, ${bn(p.area)} শতাংশ। ${bs.length ? bs.map(b => L.species(b.speciesId)).join(', ') : 'মাছ নেই'}` }; })) : html`<p class="muted">এই খামারে পুকুর যোগ হয়নি।</p>`}</section>`; })}${!D.farms.length && empty('শুরু করতে একটি খামার যোগ করুন, তারপর পুকুর ও মাছের ব্যাচ।', 'edit/farms/new', 'খামার যোগ করুন')}
    <section><h2>সব রেকর্ড</h2>${links(['farms', 'batches', 'diary', 'feedings', 'samplings', 'waterTests', 'harvests', 'notifications', 'calcs'].map(s => ({ to: `r/${s}`, title: SCHEMA[s].label, text: `${bn(D[s].length)}টি` })))}</section>` };
}

export async function pond([id], q) {
  const D = await snapshot(), p = D.ponds.find(x => x.id === id); if (!p) return missing();
  const span = { day: ['আজ', 0], week: ['৭ দিন', 6], month: ['৩০ দিন', 29] }, k = span[q.get('p')] ? q.get('p') : 'week', from = addDays(today(), -span[k][1]), s = period(D, id, from, today());
  const bs = D.batches.filter(b => b.pondId === id), tests = D.waterTests.filter(t => t.pondId === id).sort(byDate), last = tests.at(-1), al = last ? waterAlerts(D, last) : [];
  const log = ['diary', 'feedings', 'samplings', 'waterTests', 'harvests', 'treatments', 'probiotics', 'diseases', 'biofloc'].flatMap(st => D[st].filter(x => x.pondId === id && inRange(x, from, today())).map(x => ({ st, x, date: x.date, createdAt: x.createdAt }))).sort((a, b) => -byDate(a, b));
  const say = { diary: x => [x.weather, x.behaviour, x.mortality && `মৃত ${bn(x.mortality)}`, x.depth && `গভীরতা ${bn(x.depth)} মিটার`, x.size && `মাছ ${bn(x.size)} সেমি`, x.exchange && `পানি বদল ${bn(x.exchange)}%`, x.fertilizer, x.note], feedings: x => [`${bn(x.kg)} কেজি`, x.appetite && `আগ্রহ ${x.appetite}`], samplings: x => [`গড় ${bn(x.sampleWeight / x.sampleCount)} গ্রাম`], waterTests: x => WATER.filter(w => w.field && x[w.field] !== undefined).map(w => `${w.title} ${bn(x[w.field])}`), harvests: x => [`${bn(x.kg)} কেজি`, x.kind], treatments: x => [x.product, x.amount], probiotics: x => [x.product], diseases: x => [x.signs], biofloc: x => [x.floc !== undefined && `ফ্লক ${bn(x.floc)} mL/L`, x.tss !== undefined && `টিএসএস ${bn(x.tss)}`] };
  const add = (st, t) => html`<a class="btn ghost" href="#/edit/${st}/new?pondId=${id}">${t}</a>`;
  return { title: p.name, body: html`${back('ponds', 'সব পুকুর')}<h1>${p.name}</h1><p>${p.kind}, ${bn(p.area)} শতাংশ${p.depth ? `, গভীরতা ${bn(p.depth)} মিটার` : ''}</p>
    ${al.length ? html`<ul class="alerts">${al.map(a => html`<li class="${a.level}"><a href="#/${a.to}">${bnDate(last.date)}: ${a.text}</a></li>`)}</ul>` : ''}
    <section><h2>আজ লিখুন</h2><p class="row"><a class="btn" href="#/edit/diary/new?pondId=${id}">ডায়েরি</a>${add('feedings', 'খাদ্য')}${add('waterTests', 'পানি পরীক্ষা')}${add('samplings', 'নমুনা ওজন')}${add('harvests', 'আহরণ')}${add('treatments', 'চিকিৎসা')}${p.kind === 'বায়োফ্লক ট্যাংক' && add('biofloc', 'বায়োফ্লক')}</p></section>
    <section><h2>মাছের ব্যাচ</h2>${bs.length ? html`<table class="data"><thead><tr><th>ব্যাচ</th><th class="n">গড় ওজন</th><th class="n">বায়োমাস</th><th class="n">আজকের খাদ্য</th></tr></thead><tbody>${bs.map(b => { const t = batchStats(D, b, today()), r = !t.done && feedRate(b.speciesId, t.weight); return html`<tr><td><a href="#/r/batches/${b.id}">${L.species(b.speciesId)} ${b.code}</a>${b.status === 'শেষ' && ' (শেষ)'}</td><td class="n">${bn(t.weight, 1)} গ্রাম</td><td class="n">${bn(t.biomass, 1)} কেজি</td><td class="n">${r ? `${bn(t.biomass * (r.row[2] + r.row[3]) / 200)} কেজি` : '—'}</td></tr>`; })}</tbody></table><p class="muted">আজকের খাদ্য অনুমান, প্রকাশিত সারণি থেকে।</p>` : ''}<p class="row"><a class="btn ghost" href="#/edit/batches/new?pondId=${id}">ব্যাচ যোগ করুন</a></p></section>
    <section><h2>সারসংক্ষেপ</h2><nav class="tabs" aria-label="সময়">${Object.entries(span).map(([x, [l]]) => html`<a href="#/pond/${id}?p=${x}" ${x === k ? html`aria-current="page"` : ''}>${l}</a>`)}</nav><dl class="facts">${[['খাদ্য', `${bn(s.feed)} কেজি`], ['মৃত মাছ', `${bn(s.dead)} টি`], ['আহরণ', `${bn(s.harvest)} কেজি`], ['পানি বদল', `${bn(s.exchanges)} বার`], ['পানি পরীক্ষা', `${bn(s.tests)} বার`], ...s.water.map(w => [`গড় ${w.param.title}`, `${bn(w.value)} ${w.param.unit}`])].map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>
      ${log.length ? html`<h3>যা লেখা হয়েছে</h3><ul class="log">${log.map(({ st, x }) => html`<li><a href="#/r/${st}/${x.id}">${bnDate(x.date)}, ${SCHEMA[st].label}</a><span>${say[st](x).filter(Boolean).join(', ')}</span></li>`)}</ul>` : html`<p class="muted">এই সময়ে কিছু লেখা হয়নি।</p>`}</section>
    ${tests.length ? html`<section><h2>পানির রেখাচিত্র</h2><label class="field"><span>কোন মান</span><select id="wp">${WATER.filter(w => w.field && tests.some(t => t[w.field] !== undefined)).map(w => html`<option value="${w.id}">${w.title}</option>`)}</select></label><div id="wc"></div></section>` : ''}<p class="row"><a class="btn ghost" href="#/edit/ponds/${id}">পুকুরের তথ্য বদলান</a><button class="btn danger" id="del">পুকুর মুছুন</button></p>`,
    after(root) {
      root.querySelector('#del').onclick = () => erase('ponds', id, p.name);
      const sel = root.querySelector('#wp'); if (!sel) return;
      const draw = () => { const w = WATER.find(x => x.id === sel.value); if (w) root.querySelector('#wc').innerHTML = lineChart(w.title, tests.filter(t => t[w.field] !== undefined).map(t => ({ label: bnDate(t.date), value: t[w.field], x: Date.parse(`${t.date}T${t.time || '12:00'}`) })), w.unit); };
      sel.onchange = draw; draw();
    } };
}

/* ---------- business ---------- */
export async function stockPage() {
  const D = await snapshot(), rows = stock(D), t = today();
  return { title: 'মজুদ', body: html`${back('business', 'খামার ব্যবসা')}<h1>মজুদ</h1><p class="row"><a class="btn" href="#/edit/stockMoves/new">ক্রয় বা ব্যবহার লিখুন</a><a class="btn ghost" href="#/edit/inventory/new">নতুন পণ্য</a></p>${rows.length ? html`<table class="data"><thead><tr><th>পণ্য</th><th class="n">আছে</th><th>অবস্থা</th></tr></thead><tbody>${rows.map(s => html`<tr><td><a href="#/r/inventory/${s.item.id}">${s.item.name}</a></td><td class="n">${bn(s.qty)} ${s.item.unit}</td><td>${s.expiry && s.expiry < t ? html`<b class="badtext">মেয়াদ শেষ</b>` : s.item.minStock !== undefined && s.qty <= s.item.minStock ? html`<b class="badtext">কম</b>` : s.expiry ? `মেয়াদ ${bnDate(s.expiry)}` : 'ঠিক আছে'}</td></tr>`)}</tbody></table>` : empty('পণ্য যোগ করলে মজুদ কমলে ও মেয়াদ শেষের আগে সতর্কতা পাবেন।', 'edit/inventory/new', 'প্রথম পণ্য যোগ করুন')}` };
}
export async function business() {
  const D = await snapshot(), f = finance(D);
  return { title: 'খামার ব্যবসা', body: html`<h1>খামার ব্যবসা</h1><p class="row"><a class="btn" href="#/edit/expenses/new">খরচ লিখুন</a><a class="btn" href="#/edit/sales/new">বিক্রি লিখুন</a></p>
    <section><h2>এ পর্যন্ত</h2><dl class="facts">${[['বিক্রি', money(f.revenue)], ['খরচ', money(f.total)], ['নিট লাভ', money(f.net)], ['বিক্রি করা প্রতি কেজিতে খরচ', f.costKg === null ? '—' : money(f.costKg)]].map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>${barChart('খরচের খাত', f.by.map(([label, value]) => ({ label, value })), 'টাকা')}</section>
    <section><h2>মজুদ ও রেকর্ড</h2>${links([{ to: 'stock', title: 'মজুদ', text: 'খাদ্য, সার, ওষুধ ও যন্ত্রপাতি' }, { to: 'r/expenses', title: 'খরচ' }, { to: 'r/sales', title: 'বিক্রি' }, { to: 'r/suppliers', title: 'সরবরাহকারী' }, { to: 'reports/batches', title: 'ব্যাচ ও চক্রের তুলনা' }, { to: 'reports/finance', title: 'আয়-ব্যয়ের প্রতিবেদন' }])}</section><section><h2>হিসাব</h2>${links(CALCS.filter(c => c.group === 'business' || c.id === 'feed-cost').map(c => ({ to: `calc/${c.id}`, title: c.title, text: c.use })))}</section><section><h2>পাঠ</h2>${links([{ to: 'learn/business', title: 'খামার ব্যবসার পাঠ' }])}</section>` };
}

/* ---------- reports ---------- */
export async function reports([id], q) {
  if (!id) return { title: 'প্রতিবেদন', body: html`<h1>প্রতিবেদন</h1><p>প্রতিটি প্রতিবেদন CSV ফাইলে নামানো যায়, ছাপানো যায় বা PDF হিসেবে রাখা যায়।</p>${links(Object.entries(REPORTS).map(([k, [t]]) => ({ to: `reports/${k}`, title: t })))}` };
  const R = REPORTS[id]; if (!R) return missing();
  const D = await snapshot(), f = { today: today(), ...Object.fromEntries(['from', 'to', 'farmId', 'pondId'].filter(k => q.get(k)).map(k => [k, q.get(k)])) }, r = R[1](D, f);
  const pick = (key, label, rows) => html`<label class="field"><span>${label}</span><select name="${key}"><option value="">সব</option>${rows.map(x => html`<option value="${x.id}" ${x.id === f[key] ? html`selected` : ''}>${x.name}</option>`)}</select></label>`;
  return { title: `${R[0]} প্রতিবেদন`, wide: true, body: html`${back('reports', 'সব প্রতিবেদন')}<h1>${R[0]}</h1><p class="printonly">তৈরি: ${bnDate(today())}</p>
    <form id="rf" class="filters noprint"><label class="field"><span>শুরু</span><input type="date" name="from" value="${f.from ?? ''}"></label><label class="field"><span>শেষ</span><input type="date" name="to" value="${f.to ?? ''}"></label>${pick('farmId', 'খামার', D.farms)}${pick('pondId', 'পুকুর', D.ponds)}<button class="btn ghost">দেখুন</button></form>
    ${r.rows.length ? html`<p class="row noprint"><button class="btn" id="csv">CSV নামান</button><button class="btn ghost" id="print">ছাপান বা PDF করুন</button></p>${r.facts && html`<dl class="facts">${r.facts.map(([a, b, u]) => html`<div><dt>${a}</dt><dd>${bn(b)} ${u}</dd></div>`)}</dl>`}${r.lines?.map(x => lineChart(...x))}${r.bars?.filter(x => x[1].length).map(x => barChart(...x))}<div class="scroll"><table class="data"><thead><tr>${r.cols.map(c => html`<th>${c}</th>`)}</tr></thead><tbody>${r.rows.map(row => html`<tr>${row.map(c => html`<td class="${typeof c === 'number' ? 'n' : ''}">${showCell(c)}</td>`)}</tr>`)}</tbody></table></div>${r.note && html`<p class="muted">${r.note}</p>`}` : empty('এই ছাঁকনিতে কোনো রেকর্ড নেই। তারিখ বদলান বা রেকর্ড যোগ করুন।', 'ponds', 'রেকর্ড যোগ করুন')}`,
    after(root) {
      root.querySelector('#rf').addEventListener('submit', e => { e.preventDefault(); const p = new URLSearchParams([...new FormData(e.target)].filter(x => x[1])); location.hash = `#/reports/${id}${p.size ? `?${p}` : ''}`; });
      root.querySelector('#csv')?.addEventListener('click', () => download(`${id}-${today()}.csv`, DB.toCSV(r.cols, r.rows), 'text/csv;charset=utf-8'));
      root.querySelector('#print')?.addEventListener('click', () => (phone ? phone.print(document.title) : window.print()));
    } };
}

/* ---------- settings ---------- */
export async function settings() {
  const est = await navigator.storage?.estimate?.().catch(() => null), kept = await navigator.storage?.persisted?.().catch(() => false), ready = Boolean(phone) || Boolean(navigator.serviceWorker?.controller && await caches.match('./').catch(() => null));
  const countAll = async () => sum(await Promise.all(STORES.map(async s => (await DB.all(s)).length)), n => n), total = await countAll();
  return { title: 'সেটিংস', body: html`<h1>সেটিংস</h1>
    <section><h2>ব্যাকআপ</h2><p>সব তথ্য শুধু এই ফোন বা কম্পিউটারের ব্রাউজারে থাকে। ব্রাউজারের তথ্য মুছলে বা ফোন হারালে তথ্য চলে যাবে। সপ্তাহে একবার ব্যাকআপ নিন।</p><p>এখন ${bn(total)}টি রেকর্ড আছে।</p><p class="row"><button class="btn" id="save">ব্যাকআপ ফাইল নামান</button><label class="btn ghost" for="load">ব্যাকআপ থেকে ফেরান</label><input type="file" id="load" class="sr" accept=".json,application/json"></p></section>
    <section><h2>ইন্টারনেট ছাড়া ব্যবহার</h2><p>${ready ? 'অ্যাপটি অফলাইনে চলার জন্য প্রস্তুত।' : 'অফলাইন কপি এখনও তৈরি হয়নি। একবার ইন্টারনেটে খুলে পাতাটি আবার লোড করুন।'} ${kept ? 'ব্রাউজার তথ্য স্থায়ীভাবে রাখছে।' : ''}</p>${est?.usage ? html`<p class="muted">জায়গা ব্যবহার: ${bn(est.usage / 1048576, 1)} MB</p>` : ''}<table class="data"><tbody><tr><td>পাঠ, মাছ, রোগ, জরুরি পাতা, খোঁজা</td><td>অফলাইনে চলে</td></tr><tr><td>ক্যালকুলেটর, ডায়েরি, প্রতিবেদন, ব্যাকআপ</td><td>অফলাইনে চলে</td></tr><tr><td>সহকারী</td><td>অফলাইনে চলে</td></tr><tr><td>উৎসের লিংক ও FAO রোগের ছবি</td><td>ইন্টারনেট লাগে</td></tr><tr><td>প্রথমবার খোলা ও নতুন সংস্করণ</td><td>ইন্টারনেট লাগে</td></tr></tbody></table>${!phone && html`<p class="row"><button class="btn" id="install" hidden>ফোনে অ্যাপ হিসেবে বসান</button></p><p>বোতাম না দেখালে Chrome এর মেনু থেকে “Add to Home screen” বা “Install app” বেছে নিন।</p>`}</section>
    <section><h2>আরও</h2>${links([{ to: 'r/users', title: 'ব্যবহারকারী' }, { to: 'r/farms', title: 'খামার' }, { to: 'r/notifications', title: 'মনে করিয়ে দিন', text: 'তারিখ এলে হোমে দেখাবে' }, { to: 'reviews', title: 'বিষয়বস্তু পর্যালোচনা', text: 'কোন পাতা বিশেষজ্ঞ দেখেছেন' }, { to: 'refs', title: 'তথ্যের উৎস' }])}</section>
    <section><h2>এই অ্যাপ সম্পর্কে</h2><p>তথ্য FAO, SRAC, WorldFish, মৎস্য অধিদপ্তর ও গবেষণা প্রবন্ধ থেকে নেওয়া। কোনো মৎস্য বিশেষজ্ঞ এখনও পুরো অ্যাপ পর্যালোচনা করেননি। তাই এটি শেখার সহায়ক, বিশেষজ্ঞের বিকল্প নয়।</p></section>`,
    after(root) {
      root.querySelector('#save').onclick = async () => { download(`fish-farm-backup-${today()}.json`, JSON.stringify(await DB.exportAll()), 'application/json').then(ok => toast(ok ? 'ব্যাকআপ নামানো হয়েছে' : 'ব্যাকআপ রাখা হয়নি', !ok)); };
      root.querySelector('#load').onchange = async e => {
        const file = e.target.files[0]; e.target.value = ''; if (!file) return;
        try {
          let b; try { b = JSON.parse(await file.text()); } catch { throw new Error('ফাইলটি পড়া যায়নি। এটি ব্যাকআপ ফাইল নয়।'); }
          const i = DB.inspectBackup(b); if (i.problems.length) throw new Error(`ব্যাকআপে ${bn(i.problems.length)}টি সমস্যা আছে। প্রথমটি: ${i.problems[0]}`);
          if (!(await ask('ব্যাকআপ ফেরাবেন?', `ব্যাকআপের ${bn(i.total)}টি রেকর্ড বসবে এবং এখনকার ${bn(await countAll())}টি রেকর্ড মুছে যাবে। এটি ফেরানো যাবে না।`, 'ব্যাকআপ ফেরান', true))) return;
          await DB.restore(b); toast('ব্যাকআপ ফেরানো হয়েছে'); location.hash = '#/';
        } catch (x) { toast(x.message, true); }
      };
      const b = root.querySelector('#install'); if (b && window.installPrompt) { b.hidden = false; b.onclick = async () => { window.installPrompt.prompt(); await window.installPrompt.userChoice; window.installPrompt = null; b.hidden = true; }; }
    } };
}
