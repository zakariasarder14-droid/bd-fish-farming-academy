// Screens built from stored content: home, lessons, species, water, health, live food, assistant, references.
import { html, today, bnDate, toast, badge, refList, refItem, listOf, warn, links, empty, unknown, back } from './ui.js';
import { bn, CALC, CALCS, PROTO_NAMES } from './calc.js';
import * as DB from './db.js';
import { snapshot, alerts, batchStats } from './farm.js';
import { LESSONS, LESSON, MODULES, LEVELS, search, KIND } from './library.js';
import { answer, SECTIONS, SAMPLES } from './assistant.js';
import { figure, fish } from './figures.js';
import { SPECIES, SPECIES_BY_ID, SPECIES_FIELDS, CATEGORIES } from '../data/species.js';
import { WATER } from '../data/water.js';
import { EMERGENCIES } from '../data/emergency.js';
import { DISEASES, SIGNS, screen } from '../data/disease.js';
import { LIVE_FOODS, LIVE_FOOD_WARNING, LIVE_FOOD_OTHERS } from '../data/livefood.js';
import { CHEMICALS, SAFETY_RULES, STATUS, NOT_VERIFIED, NOT_VERIFIED_EN } from '../data/safety.js';
import { PROTOCOLS, HORMONE_WARNING } from '../data/protocols.js';
import { INGREDIENTS, FEED_TABLES } from '../data/feed.js';
import { HATCHERY_EQUIPMENT, HATCHERY_CHECKLIST } from '../data/lessons-2.js';
import { REFS, GRADE, CHECKED, weakest } from '../data/refs.js';

const sec = (title, body) => (body && String(body) ? html`<section><h2>${title}</h2>${typeof body === 'string' ? html`<p>${body}</p>` : body}</section>` : '');
const missing = what => ({ title: 'পাওয়া যায়নি', body: html`<h1>পাতাটি পাওয়া যায়নি</h1>${empty(`${what} এই অ্যাপে নেই।`, '', 'হোমে যান')}` });

/** Verification line for medical, chemical, breeding and feed content (brief, section 11). */
async function review(contentId, risky) {
  const rows = (await DB.all('reviews')).filter(r => r.contentId === contentId).sort((a, b) => (a.date < b.date ? 1 : -1));
  if (!risky && !rows.length) return '';
  const r = rows[0];
  return html`<aside class="review ${r?.verdict === 'সঠিক' ? 'good' : ''}"><b>বিশেষজ্ঞ পর্যালোচনা:</b> ${r ? html`${r.verdict}। ${r.reviewer}, ${r.position}, ${bnDate(r.date)}। ${r.note} <small>নাম ও পদবি এই ফোনে হাতে লেখা; অ্যাপ যাচাই করে না।</small>` : 'বাকি। প্রয়োগের আগে মৎস্য কর্মকর্তাকে দেখান।'} <a href="#/edit/reviews/new?contentId=${contentId}">পর্যালোচনা লিখুন</a></aside>`;
}

/* ---------- home ---------- */
export async function home() {
  const D = await snapshot(), list = alerts(D, today()), doneIds = new Set(D.progress.map(p => p.lessonId));
  const at = (...names) => SPECIES.filter(s => names.includes(s.layer));
  const band = (cls, name, items) => html`<div class="band ${cls}"><h2>${name}</h2><ul>${items.map(s => html`<li><a href="#/species/${s.id}">${fish()}${s.bn}</a></li>`)}</ul></div>`;
  const next = LESSONS.find(l => l.level === 1 && !doneIds.has(l.id));
  const live = D.batches.filter(b => b.status === 'চলমান').map(b => ({ b, s: batchStats(D, b, today()), p: D.ponds.find(p => p.id === b.pondId) }));
  return { title: 'হোম', wide: true, body: html`
    ${list.length ? html`<section><h2>আজ নজর দিন</h2><ul class="alerts">${list.map(a => html`<li class="${a.level}"><a href="#/${a.to}">${a.text}</a></li>`)}</ul></section>` : ''}
    <section class="pondview"><div class="shore"><h1>বাংলাদেশ মৎস্য চাষ একাডেমি</h1><p>শেখা, হিসাব আর খামারের খাতা এক জায়গায়। একবার খোলার পর ইন্টারনেট ছাড়াও চলে।</p>
      <form id="find" role="search"><label for="q" class="sr">খুঁজুন</label><input id="q" name="q" type="search" placeholder="যেমন: অক্সিজেন"><button class="btn">খুঁজুন</button></form></div>
      <div class="water">${band('top', 'ওপরের স্তর', at('ওপরের স্তর', 'ওপর ও মাঝের স্তর'))}${band('mid', 'মাঝের স্তর', at('মাঝের স্তর'))}${band('low', 'নিচের স্তর', at('নিচের স্তর'))}</div><p class="mud">কোন মাছ কোন স্তরে থাকে। <a href="#/lesson/a08">মিশ্র চাষ শিখুন</a></p></section>
    <section><h2>আমার পুকুর</h2>${live.length ? html`<table class="data"><thead><tr><th>পুকুর</th><th>মাছ</th><th class="n">গড় ওজন</th><th class="n">মোট মাছ</th></tr></thead><tbody>${live.map(({ b, s, p }) => html`<tr><td><a href="#/pond/${b.pondId}">${p?.name}</a></td><td>${SPECIES_BY_ID[b.speciesId]?.bn}</td><td class="n">${bn(s.weight, 1)} গ্রাম</td><td class="n">${bn(s.biomass, 1)} কেজি</td></tr>`)}</tbody></table><p class="row"><a class="btn" href="#/ponds">পুকুর ডায়েরি খুলুন</a></p>` : D.ponds.length ? empty('পুকুর যোগ করা আছে, কিন্তু কোনো চলমান মাছের ব্যাচ নেই।', 'edit/batches/new', 'মাছের ব্যাচ যোগ করুন') : empty('পুকুর যোগ করলে এখানে মাছের ওজন, খাদ্য ও সতর্কতা দেখা যাবে।', D.farms.length ? 'edit/ponds/new' : 'edit/farms/new', D.farms.length ? 'প্রথম পুকুর যোগ করুন' : 'আগে খামার যোগ করুন')}</section>
    <section><h2>পড়াশোনা</h2><p>${bn(doneIds.size)}টি পাঠের পরীক্ষা দিয়েছেন, মোট পাঠ ${bn(LESSONS.length)}টি।</p>${next && links([{ to: `lesson/${next.id}`, title: next.title, text: 'পরের পাঠ' }])}</section>
    <section><h2>তাড়াতাড়ি যান</h2>${links([{ to: 'calc/feed-day', title: 'আজকের খাদ্য কত', text: 'মাছের ওজন থেকে হিসাব' }, { to: 'calc/stocking', title: 'কত পোনা ছাড়ব', text: 'পুকুরের আয়তন থেকে' }, { to: 'screen', title: 'মাছ অসুস্থ মনে হচ্ছে', text: 'লক্ষণ মিলিয়ে দেখুন' }, { to: 'assistant', title: 'প্রশ্ন করুন', text: 'অ্যাপের তথ্য থেকে উত্তর' }])}</section>`,
    after: root => root.querySelector('#find').addEventListener('submit', e => { e.preventDefault(); location.hash = `#/search?q=${encodeURIComponent(root.querySelector('#q').value)}`; }) };
}

export async function searchPage(_, q) {
  const text = q.get('q') ?? '', hits = search(text, 40);
  return { title: 'খুঁজুন', body: html`<h1>খুঁজুন</h1><form id="find" role="search" class="row"><label for="q" class="sr">খুঁজুন</label><input id="q" type="search" value="${text}"><button class="btn">খুঁজুন</button></form>
    ${text && (hits.length ? html`<p class="muted">${bn(hits.length)}টি ফল</p>${links(hits.map(h => ({ to: h.to, title: h.title, text: KIND[h.kind] })))}` : empty(`“${text}” এর জন্য কিছু পাওয়া যায়নি। ছোট একটি শব্দ দিয়ে চেষ্টা করুন।`, 'learn', 'সব পাঠ দেখুন'))}`,
    after: root => root.querySelector('#find').addEventListener('submit', e => { e.preventDefault(); location.hash = `#/search?q=${encodeURIComponent(root.querySelector('#q').value)}`; }) };
}

/* ---------- lessons ---------- */
/** Species that a lesson names as whole words. */
function lessonSpecies(l) {
  const text = [l.title, l.what, l.much, l.when, ...l.how, ...l.need].join(' ');
  return SPECIES.filter(s => s.id !== 'bata' && new RegExp(`(^|[^\\u0980-\\u09FF])${s.bn.replace(/ \(.*/, '')}(ের|র|য়|ে)?(?![\\u0980-\\u09FF])`).test(text));
}
async function about(l) {
  const r = (await DB.all('reviews')).filter(x => x.contentId === `lesson/${l.id}`).sort((a, b) => (a.date < b.date ? 1 : -1))[0], sp = lessonSpecies(l);
  const rows = [['স্তর', LEVELS[l.level]], ['প্রজাতি', sp.length ? sp.map(s => s.bn).join(', ') : 'নির্দিষ্ট প্রজাতির নয়'], ['প্রমাণের মান', `${weakest(l.refs)}: ${GRADE[weakest(l.refs)].label}`], ['উৎস দেখা হয়েছে', l.refs.length ? bnDate(CHECKED) : 'এই পাঠের উৎস নেই'], ['পর্যালোচক', r ? `${r.reviewer}, ${r.position}` : 'কেউ এখনও দেখেননি'], ['হালনাগাদের অবস্থা', !r ? 'বিশেষজ্ঞ পর্যালোচনা বাকি' : r.verdict === 'সঠিক' ? `পর্যালোচনা হয়েছে, ${bnDate(r.date)}` : `${r.verdict}, ${bnDate(r.date)}`]];
  return html`<details class="about"><summary>এই পাঠের তথ্য</summary><dl class="facts">${rows.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></details>`;
}
export async function learn([mod], q) {
  const P = Object.fromEntries((await DB.all('progress')).map(p => [p.lessonId, p]));
  if (mod && !MODULES[mod]) return missing('এই বিভাগ');
  const level = Number(q.get('level')) || 0, show = Object.entries(MODULES).filter(([k]) => !mod || k === mod);
  return { title: mod ? MODULES[mod][0] : 'শিখুন', body: html`${mod && back('learn', 'সব বিভাগ')}<h1>${mod ? MODULES[mod][0] : 'শিখুন'}</h1><p>${mod ? MODULES[mod][1] : 'নতুন হলে “শুরু” স্তরের পাঠ দিয়ে আরম্ভ করুন।'}</p>
    <nav class="tabs" aria-label="শেখার স্তর">${[[0, 'সব'], ...Object.entries(LEVELS)].map(([k, l]) => html`<a href="#/learn${mod ? `/${mod}` : ''}${Number(k) ? `?level=${k}` : ''}" ${Number(k) === level ? html`aria-current="page"` : ''}>${l}</a>`)}</nav>
    ${show.map(([k, [name]]) => { const ls = LESSONS.filter(l => l.mod === k && (!level || l.level === level)); return ls.length ? html`<section><h2>${name}</h2>${links(ls.map(l => ({ to: `lesson/${l.id}`, title: l.title, text: `${LEVELS[l.level]} স্তর${P[l.id] ? `, পরীক্ষা ${bn(P[l.id].score)}/${bn(P[l.id].total)}` : ''}` })))}</section>` : ''; })}
    ${!mod && html`<section><h2>আরও শেখার বিষয়</h2>${links([{ to: 'species', title: '৫০টি মাছ ও চিংড়ি' }, { to: 'livefood', title: 'জীবন্ত খাদ্য উৎপাদন' }, { to: 'protocols', title: 'প্রজাতিভিত্তিক প্রজনন প্রোটোকল' }, { to: 'refs', title: 'তথ্যের উৎস' }])}</section>`}` };
}

export async function lesson([id]) {
  const l = LESSON[id]; if (!l) return missing('এই পাঠ');
  const same = LESSONS.filter(x => x.mod === l.mod), n = same.indexOf(l), old = await DB.get('progress', `p-${id}`);
  return { title: l.title, body: html`${back(`learn/${l.mod}`, MODULES[l.mod][0])}<h1>${l.title}</h1><p class="muted">${l.en}. ${LEVELS[l.level]} স্তর।</p>${badge(l.refs)}${await about(l)}${await review(`lesson/${id}`, l.high)}
    ${sec('এই পাঠে যা শিখবেন', listOf(l.obj))}${sec('এটা কী', l.what)}${figure(id)}${sec('কেন দরকার', l.why)}${sec('কখন করবেন', l.when)}${sec('কী কী লাগবে', listOf(l.need))}${sec('কীভাবে করবেন', listOf(l.how, 'ol'))}${sec('কতটুকু', l.much)}${sec('খরচ', l.cost ?? 'যাচাই করা বর্তমান দর এই অ্যাপে নেই। স্থানীয় দর নিয়ে ক্যালকুলেটরে বসান।')}
    ${l.high && l.mod === 'breeding' && warn(HORMONE_WARNING)}<section class="risk"><h2>ঝুঁকি</h2>${listOf(l.risk)}</section>${sec('সাধারণ ভুল', listOf(l.avoid))}${sec('সমস্যা হলে', listOf(l.trouble))}${sec('কীভাবে বুঝবেন কাজ হয়েছে', l.ok)}
    ${l.calc && sec('হিসাব করুন', links([{ to: `calc/${l.calc}`, title: CALC[l.calc].title, text: CALC[l.calc].use }]))}
    <section><h2>নিজেকে যাচাই করুন</h2>${old && html`<p class="muted">আগের ফল: ${bn(old.score)}/${bn(old.total)}, ${bnDate(old.date)}</p>`}<form id="quiz">${l.quiz.map((x, i) => html`<fieldset><legend>${x.q}</legend>${x.options.map((o, j) => html`<label class="opt"><input type="radio" name="q${i}" value="${j}"> ${o}</label>`)}<p class="feedback" id="f${i}"></p></fieldset>`)}<button class="btn">উত্তর দেখুন</button><p id="score" role="status"></p></form></section>
    ${refList(l.refs)}<nav class="row between">${n > 0 ? html`<a href="#/lesson/${same[n - 1].id}">আগের পাঠ: ${same[n - 1].title}</a>` : html`<span></span>`}${same[n + 1] && html`<a href="#/lesson/${same[n + 1].id}">পরের পাঠ: ${same[n + 1].title}</a>`}</nav>`,
    after: root => root.querySelector('#quiz').addEventListener('submit', async e => {
      e.preventDefault(); const F = new FormData(e.target);
      if (l.quiz.some((_, i) => F.get(`q${i}`) === null)) return toast('সব প্রশ্নের উত্তর দিন', true);
      let score = 0;
      l.quiz.forEach((x, i) => { const ok = Number(F.get(`q${i}`)) === x.answer; score += ok; const el = root.querySelector(`#f${i}`); el.textContent = ok ? `ঠিক। ${x.why}` : `সঠিক উত্তর: ${x.options[x.answer]}। ${x.why}`; el.className = `feedback ${ok ? 'good' : 'bad'}`; });
      await DB.put('progress', { id: `p-${id}`, lessonId: id, score, total: l.quiz.length, date: today() });
      root.querySelector('#score').textContent = `আপনার ফল ${bn(score)}/${bn(l.quiz.length)}। সংরক্ষিত হয়েছে।`;
    }) };
}

/* ---------- species ---------- */
export async function species([id], q) {
  if (id) {
    const s = SPECIES_BY_ID[id]; if (!s) return missing('এই মাছ');
    const P = PROTOCOLS.filter(p => p.speciesId === id), D = DISEASES.filter(d => r2(d, s) && NAMED[d.id]?.test(s.diseases ?? ''));
    return { title: s.bn, body: html`${back('species', 'সব মাছ ও চিংড়ি')}<h1>${s.bn}</h1><p>${s.en}, <i lang="la">${s.sci}</i></p>${badge(s.refs)}
      ${s.banned && html`<p class="warn"><b>নিষিদ্ধ।</b> এই মাছ চাষ, বিক্রি বা মজুদ করবেন না।</p>`}${s.note && html`<p>${s.note}</p>`}
      <dl class="facts"><div><dt>শ্রেণি</dt><dd>${s.cat}</dd></div><div><dt>উৎস</dt><dd>${s.origin}</dd></div><div><dt>চাষের অবস্থা</dt><dd>${s.status}</dd></div><div><dt>সরকারি অনুমোদন</dt><dd>${s.banned ? 'নিষিদ্ধ' : s.id === 'vannamei' ? 'শর্তসাপেক্ষ; লিখিত অনুমতি লাগে' : html`<span class="unverified">সরকারি তালিকা দেখা যায়নি; মৎস্য অফিসে জেনে নিন</span>`}</dd></div>${s.banned ? '' : SPECIES_FIELDS.map(([k, l]) => html`<div><dt>${l}</dt><dd>${s[k] ?? unknown}</dd></div>`)}</dl>
      ${!s.banned && html`<p class="muted">ছবি এখনও যোগ হয়নি। অর্থনৈতিক লাভ দেখতে নিজের খরচ দিয়ে <a href="#/calc/profit">লাভ-ক্ষতির হিসাব</a> করুন।</p>`}
      ${P.length ? sec('প্রজনন প্রোটোকল', links(P.map(p => ({ to: 'protocols', title: p.agent, text: p.calc ? 'প্রকাশিত ডোজ আছে' : 'ডোজ যাচাই হয়নি' })))) : ''}${D.length ? sec('রোগ, প্রতিরোধ ও চিকিৎসার পাতা', links(D.map(d => ({ to: `disease/${d.id}`, title: d.title })))) : ''}${refList(s.refs)}` };
  }
  const cat = q.get('cat') ?? '';
  return { title: 'মাছ ও চিংড়ি', body: html`<h1>মাছ ও চিংড়ি</h1><p>৫০টি প্রজাতি ও জাত। যে তথ্যের উৎস পাওয়া যায়নি, সেখানে তা লেখা আছে।</p>
    <nav class="tabs" aria-label="শ্রেণি">${[['', 'সব'], ...Object.entries(CATEGORIES)].map(([k, l]) => html`<a href="#/species${k ? `?cat=${k}` : ''}" ${k === cat ? html`aria-current="page"` : ''}>${l}</a>`)}</nav>
    <label class="field"><span>নাম দিয়ে ছাঁকুন</span><input id="filter" type="search"></label><div id="list">${links(SPECIES.filter(s => !cat || s.group === cat).map(s => ({ to: `species/${s.id}`, title: s.bn, text: `${s.en}. ${s.status}` })))}</div>`,
    after: root => root.querySelector('#filter').addEventListener('input', e => { const v = e.target.value.trim().toLowerCase(); for (const li of root.querySelectorAll('#list li')) li.hidden = !li.textContent.toLowerCase().includes(v); }) };
}
// Which disease page belongs to a name in the species' own disease list.
const NAMED = { eus: /ইইউএস/, aeromonas: /অ্যারোমোনাস|সেপটিসেমিয়া/, columnaris: /কলামনারিস/, strep: /স্ট্রেপ/, dropsy: /ড্রপসি/, gill: /ফুলকা পচা/, ich: /ইক|সাদা দাগ(?! \(Myxobolus)/, saprolegnia: /ছত্রাক/, argulus: /উকুন/, trichodina: /ট্রাইকোডিনা/, wssv: /WSSV/, vibrio: /ভিব্রিও/ };
const r2 = (d, s) => (s.group === 'shrimp' ? d.host.includes('চিংড়ি') : d.host.includes('মাছ'));

/* ---------- emergency ---------- */
export async function emergency([id]) {
  if (id) {
    const e = EMERGENCIES.find(x => x.id === id); if (!e) return missing('এই জরুরি পাতা');
    return { title: e.title, body: html`${back('emergency', 'সব জরুরি অবস্থা')}<h1>${e.title}</h1><section class="urgent"><h2>এখনই করুন</h2>${listOf(e.now, 'ol')}</section><section class="risk"><h2>যা করবেন না</h2>${listOf(e.dont)}</section>
      <div class="two">${sec('লক্ষণ', listOf(e.signs))}${sec('সম্ভাব্য কারণ', listOf(e.causes))}</div>${sec('যা লাগবে', listOf(e.gear))}${sec('কী পরীক্ষা করবেন', listOf(e.test))}${sec('সামলে ওঠা', listOf(e.recover))}${sec('পরে যেন না হয়', listOf(e.prevent))}${sec('কখন বিশেষজ্ঞ ডাকবেন', e.expert)}<p class="row"><a class="btn" href="#/edit/diary/new">ডায়েরিতে লিখে রাখুন</a></p>${refList(e.refs)}` };
  }
  return { title: 'জরুরি সাহায্য', body: html`<h1>জরুরি সাহায্য</h1><p>পুকুরে কী দেখছেন, সেটি বেছে নিন। ইন্টারনেট ছাড়াও এই পাতাগুলো খোলে।</p>${html`<ul class="links hot">${EMERGENCIES.map(e => html`<li><a href="#/emergency/${e.id}"><b>${e.title}</b><span>${e.signs[0]}</span></a></li>`)}</ul>`}<p>প্রাণের ঝুঁকি, আগুন বা বিষক্রিয়ায় <a href="tel:999">৯৯৯</a> এ ফোন করুন। মাছের বিষয়ে উপজেলা মৎস্য কর্মকর্তাকে জানান।</p>` };
}

/* ---------- water ---------- */
export async function water([id]) {
  if (id) {
    const p = WATER.find(x => x.id === id); if (!p) return missing('এই পানির মান');
    return { title: p.title, body: html`${back('water', 'পানির মান')}<h1>${p.title}</h1><p class="muted">${p.en}${p.unit && `, একক ${p.unit}`}</p>${badge(p.refs)}${sec('এটা কী', p.what)}${sec('কেন দরকার', p.why)}${sec('কীভাবে মাপবেন', html`<p>যন্ত্র: ${p.gear}।</p><p>${p.sample}</p>`)}
      <section><h2>প্রজাতি বা পদ্ধতি অনুযায়ী মান</h2>${p.ranges.length ? html`<table class="data"><thead><tr><th>কার জন্য</th><th>মান ${p.unit && `(${p.unit})`}</th><th>উৎস</th></tr></thead><tbody>${p.ranges.map(r => html`<tr><td>${r[0]}</td><td>${r[4]}</td><td>${REFS[r[5]].publisher}</td></tr>`)}</tbody></table><p class="muted">সব মাছের জন্য এক মান নেই। তালিকায় না থাকলে অনুমান করবেন না।</p>` : html`<p class="unverified">প্রজাতিভিত্তিক যাচাই করা মান নেই।</p>`}${p.note && html`<p>${p.note}</p>`}</section>
      ${sec('অস্বাভাবিক হওয়ার কারণ', listOf(p.causes))}${sec('এখন কী করবেন', listOf(p.now))}${sec('প্রতিরোধ', listOf(p.prevent))}${links([p.emergency && { to: `emergency/${p.emergency}`, title: 'জরুরি পাতা খুলুন' }, p.calc && { to: `calc/${p.calc}`, title: CALC[p.calc].title }, { to: 'edit/waterTests/new', title: 'পরীক্ষার ফল লিখুন' }].filter(Boolean))}${refList(p.refs)}` };
  }
  return { title: 'পানির মান', body: html`<h1>পানির মান</h1><p class="row"><a class="btn" href="#/edit/waterTests/new">পরীক্ষার ফল লিখুন</a><a class="btn ghost" href="#/reports/water">আগের ফল ও রেখাচিত্র</a></p><section><h2>১৫টি মান</h2>${links(WATER.map(p => ({ to: `water/${p.id}`, title: p.title, text: p.what })))}</section>
    <section><h2>হিসাব</h2>${links(CALCS.filter(c => c.group === 'water').map(c => ({ to: `calc/${c.id}`, title: c.title, text: c.use })))}</section><section><h2>শৈবাল ও পানির রং</h2>${links(LESSONS.filter(l => l.mod === 'algae' || l.id === 'p07').map(l => ({ to: `lesson/${l.id}`, title: l.title })))}</section>` };
}

/* ---------- health ---------- */
const NOTDX = 'এটি প্রাথমিক মিলিয়ে দেখা, রোগ নির্ণয় নয়। ছবি বা লক্ষণ দেখে রোগ নিশ্চিত হয় না; ল্যাব পরীক্ষা লাগে।';
export async function health() {
  return { title: 'মাছের স্বাস্থ্য', body: html`<h1>মাছের স্বাস্থ্য</h1><p class="row"><a class="btn" href="#/screen">লক্ষণ মিলিয়ে দেখুন</a><a class="btn ghost" href="#/edit/diseases/new">রোগের রেকর্ড লিখুন</a></p><section><h2>রোগ ও সমস্যা</h2>${links(DISEASES.map(d => ({ to: `disease/${d.id}`, title: d.title, text: `${d.type}. ${d.host}` })))}</section>
    <section><h2>ওষুধ ও প্রোবায়োটিক</h2>${links([{ to: 'safety', title: 'ওষুধ ও রাসায়নিকের নিরাপত্তা', text: 'নিষিদ্ধ ও সতর্কতার তালিকা' }, { to: 'learn/probiotic', title: 'প্রোবায়োটিক শিখুন' }, { to: 'r/treatments', title: 'চিকিৎসার রেকর্ড' }, { to: 'r/probiotics', title: 'প্রোবায়োটিক প্রয়োগের রেকর্ড' }, { to: 'r/chemicals', title: 'আমার যাচাই করা পণ্য' }])}</section>` };
}
export async function disease([id]) {
  const d = DISEASES.find(x => x.id === id); if (!d) return missing('এই রোগ');
  return { title: d.title, body: html`${back('health', 'মাছের স্বাস্থ্য')}<h1>${d.title}</h1><p class="muted">${d.en}. ${d.type}. ${d.host}।</p>${badge(d.refs)}${await review(`disease/${id}`, true)}${d.emergency && links([{ to: `emergency/${d.emergency}`, title: 'জরুরি পাতা খুলুন' }])}${sec('লক্ষণ', listOf([...d.look, ...d.signs.map(s => SIGNS[s])]))}${sec('কারণ', d.cause)}${sec('একই রকম দেখায়', d.differ)}${sec('নিশ্চিত হওয়ার পরীক্ষা', listOf(d.test))}${sec('প্রতিরোধ ও জৈব নিরাপত্তা', listOf([...d.prevent, 'আক্রান্ত পুকুরের জাল ও পানি অন্য পুকুরে নেবেন না']))}${sec('চিকিৎসা', d.treat)}${d.note && warn(d.note)}${sec('বিশেষজ্ঞ', d.expert)}
    <p class="muted">রোগের ছবি এই অ্যাপে নেই, কারণ ব্যবহারের অনুমতিসহ যাচাই করা ছবি এখনও সংগ্রহ হয়নি। <a href="https://www.fao.org/4/y1679e/y1679e00.htm" target="_blank" rel="noopener">FAO রোগ নির্দেশিকায় ছবি দেখুন</a> (ইন্টারনেট লাগবে)।</p>${refList(d.refs)}` };
}
export async function screening() {
  const shrimpSigns = ['shellspot', 'shrimpred', 'hepato', 'soft', 'noeat', 'mass'];
  const boxes = host => Object.entries(SIGNS).filter(([k]) => (host === 'shrimp' ? shrimpSigns.includes(k) : !shrimpSigns.slice(0, 4).includes(k))).map(([k, l]) => html`<label class="opt"><input type="checkbox" name="s" value="${k}"> ${l}</label>`);
  return { title: 'লক্ষণ মিলিয়ে দেখুন', body: html`${back('health', 'মাছের স্বাস্থ্য')}<h1>লক্ষণ মিলিয়ে দেখুন</h1>${warn(NOTDX)}<form id="sc"><fieldset><legend>কোন প্রাণী?</legend><label class="opt"><input type="radio" name="host" value="fish" checked> মাছ</label><label class="opt"><input type="radio" name="host" value="shrimp"> চিংড়ি</label></fieldset><fieldset><legend>যা দেখছেন, সব বেছে নিন</legend><div id="signs" class="cols">${boxes('fish')}</div></fieldset>
    <label class="field"><span>ছবি পাশে রেখে মেলান (ঐচ্ছিক, অ্যাপ ছবি বিশ্লেষণ করে না)</span><input type="file" id="pic" accept="image/*"></label><img id="prev" alt="আপনার বেছে নেওয়া ছবি" hidden><button class="btn">সম্ভাব্য কারণ দেখুন</button></form><div id="res" role="status"></div>`,
    after: root => {
      const f = root.querySelector('#sc');
      f.addEventListener('change', e => {
        if (e.target.name === 'host') root.querySelector('#signs').innerHTML = html`${boxes(e.target.value)}`;
        if (e.target.id === 'pic' && e.target.files[0]) { const im = root.querySelector('#prev'); URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(e.target.files[0]); im.hidden = false; }
      });
      f.addEventListener('submit', e => {
        e.preventDefault(); const F = new FormData(f), signs = F.getAll('s'); if (!signs.length) return toast('অন্তত একটি লক্ষণ বেছে নিন', true);
        const hits = screen(signs, F.get('host')), text = signs.map(s => SIGNS[s]).join(', ');
        root.querySelector('#res').innerHTML = html`<h2>মিল পাওয়া গেছে</h2>${hits.length ? html`<ul class="links">${hits.map(h => html`<li><a href="#/disease/${h.disease.id}"><b>${h.disease.title}</b><span>মিলেছে: ${h.hit.map(s => SIGNS[s]).join(', ')}। নিশ্চিত হতে: ${h.disease.test[0]}</span></a></li>`)}</ul>` : html`<p>এই লক্ষণের সঙ্গে তালিকার কোনো রোগ মেলেনি।</p>`}${warn(NOTDX)}<p>আগে পানির অক্সিজেন, অ্যামোনিয়া ও pH মাপুন।</p><p class="row"><a class="btn" href="#/edit/diseases/new?signs=${encodeURIComponent(text)}">রোগের রেকর্ডে লিখুন</a></p>`;
      });
    } };
}
export async function safety() {
  const grp = s => CHEMICALS.filter(c => c.status === s);
  return { title: 'ওষুধ ও রাসায়নিক', body: html`${back('health', 'মাছের স্বাস্থ্য')}<h1>ওষুধ ও রাসায়নিকের নিরাপত্তা</h1>${warn(NOT_VERIFIED)}<p lang="en" class="muted">${NOT_VERIFIED_EN}</p><p>সরকারের অনুমোদিত মৎস্য ওষুধের তালিকা এই অ্যাপ তৈরির সময় পাওয়া যায়নি। তাই এখানে কোনো পণ্যকে “অনুমোদিত” বলা হয়নি এবং ওষুধের মাত্রা দেওয়া হয়নি।</p>${await review('safety', true)}${sec('নিরাপত্তার নিয়ম', listOf(SAFETY_RULES))}
    ${['banned', 'restricted', 'unverified'].map(s => html`<section><h2>${STATUS[s]}</h2>${grp(s).map(c => html`<article class="chem ${s}"><h3>${c.name}</h3><p class="muted">${c.en}. ${c.group}</p><p>${c.why}</p>${c.calc && html`<a href="#/calc/${c.calc}">${CALC[c.calc].title}</a>`}${refList(c.refs)}</article>`)}</section>`)}<p class="row"><a class="btn" href="#/edit/chemicals/new">মৎস্য অফিসে যাচাই করা পণ্য যোগ করুন</a></p>` };
}

/* ---------- hatchery, breeding ---------- */
export async function hatchery() {
  const key = `check-${today()}`; let done = []; try { done = JSON.parse(localStorage.getItem(key)) ?? []; } catch { /* storage blocked: list still works for this visit */ }
  return { title: 'হ্যাচারি', body: html`<h1>হ্যাচারি</h1><p class="row"><a class="btn" href="#/edit/breedings/new">প্রজনন রেকর্ড লিখুন</a><a class="btn ghost" href="#/reports/hatchery">ব্যাচ তুলনা করুন</a></p>
    <section><h2>আজকের কাজের তালিকা</h2><div id="chk">${HATCHERY_CHECKLIST.map((x, i) => html`<label class="opt"><input type="checkbox" value="${i}" ${done.includes(i) ? html`checked` : ''}> ${x}</label>`)}</div></section>
    <section><h2>রেকর্ড</h2>${links([['broodstock', 'ব্রুড মাছ'], ['breedings', 'প্রজনন'], ['eggBatches', 'ডিম'], ['hatchBatches', 'হ্যাচিং'], ['fryBatches', 'পোনা']].map(([s, t]) => ({ to: `r/${s}`, title: t })))}</section>
    <section><h2>হিসাব</h2>${links(CALCS.filter(c => c.group === 'hatchery').map(c => ({ to: `calc/${c.id}`, title: c.title, text: c.use })))}</section>
    <section><h2>প্রজনন প্রোটোকল</h2>${links([{ to: 'protocols', title: 'প্রজাতিভিত্তিক প্রোটোকল', text: 'প্রকাশিত ডোজ, সময় ও উৎস' }])}</section>
    ${['hatchery', 'breeding'].map(m => html`<section><h2>${MODULES[m][0]}</h2>${links(LESSONS.filter(l => l.mod === m).map(l => ({ to: `lesson/${l.id}`, title: l.title })))}</section>`)}
    <section><h2>যন্ত্রপাতির তালিকা</h2><dl class="facts">${HATCHERY_EQUIPMENT.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></section>`,
    after: root => root.querySelector('#chk').addEventListener('change', () => { try { localStorage.setItem(key, JSON.stringify([...root.querySelectorAll('#chk :checked')].map(x => Number(x.value)))); } catch { /* storage blocked */ } }) };
}
export async function protocols() {
  const dose = (d, u) => d.map(([a, b]) => (b ? `${bn(a)}${b > a ? `–${bn(b)}` : ''} ${u === 'ml/kg' ? 'মিলি/কেজি' : u}` : 'দেওয়া হয় না')).join(', তারপর ');
  const F = [['maturity', 'পরিপক্বতা'], ['brood', 'ব্রুডের ওজন'], ['sexing', 'লিঙ্গ চেনা'], ['season', 'মৌসুম'], ['temp', 'তাপমাত্রা'], ['density', 'ব্রুডের ঘনত্ব'], ['equipment', 'যন্ত্রপাতি'], ['site', 'ইনজেকশনের জায়গা'], ['ovulation', 'ওভুলেশন'], ['eggs', 'ডিম'], ['incubation', 'ইনকিউবেশন'], ['hatch', 'ফোটার সময়'], ['water', 'পানির মান'], ['first', 'প্রথম খাবার'], ['fail', 'ব্যর্থতার কারণ']];
  return { title: 'প্রজনন প্রোটোকল', body: html`${back('hatchery', 'হ্যাচারি')}<h1>প্রজাতিভিত্তিক প্রজনন প্রোটোকল</h1>${warn(HORMONE_WARNING)}<p>এখানে শুধু প্রকাশিত উৎসের তথ্য আছে। তালিকায় না থাকা প্রজাতিতে এই ডোজ ব্যবহার করবেন না।</p>
    ${await Promise.all(PROTOCOLS.map(async p => html`<details class="proto"><summary><b>${PROTO_NAMES[p.speciesId] ?? SPECIES_BY_ID[p.speciesId].bn}</b>: ${p.agent}</summary>${badge(p.refs)}${await review(`protocol/${p.id}`, true)}${p.calc ? html`<dl class="facts"><div><dt>স্ত্রী মাছের ডোজ</dt><dd>${dose(p.female, p.unit)}</dd></div><div><dt>পুরুষ মাছের ডোজ</dt><dd>${dose(p.male, p.unit)}</dd></div><div><dt>ডোজের ব্যবধান</dt><dd>${p.gap}</dd></div><div><dt>পণ্যের ঘনত্ব</dt><dd>${p.conc ?? 'আপনার পণ্যের লেবেল দেখুন'}</dd></div>${F.map(([k, l]) => html`<div><dt>${l}</dt><dd>${p[k] ?? unknown}</dd></div>`)}<div><dt>বেঁচে থাকা দেখা</dt><dd>প্রতি ব্যাচে মোট ডিম, নিষিক্ত ডিম, ফোটা রেণু ও ধানী গুনে <a href="#/r/eggBatches">রেকর্ডে লিখুন</a></dd></div></dl><p><a href="#/calc/hormone">রেফারেন্স হিসাব খুলুন</a></p>` : ''}${p.conflict && warn(p.conflict)}${refList(p.refs)}</details>`))}` };
}

/* ---------- feed, live food, shrimp, modern ---------- */
export async function feed() {
  return { title: 'খাদ্য ও পুষ্টি', body: html`<h1>খাদ্য ও পুষ্টি</h1><p class="row"><a class="btn" href="#/calc/feed-day">আজকের খাদ্য হিসাব</a><a class="btn ghost" href="#/edit/feedings/new">খাদ্য প্রয়োগ লিখুন</a></p>
    <section><h2>হিসাব</h2>${links(CALCS.filter(c => c.group === 'feed').map(c => ({ to: `calc/${c.id}`, title: c.title, text: c.use })))}</section><section><h2>পাঠ</h2>${links(LESSONS.filter(l => l.mod === 'feed' || l.id === 'p04').map(l => ({ to: `lesson/${l.id}`, title: l.title })))}</section>
    <section><h2>খাদ্যের হারের সারণি</h2>${Object.values(FEED_TABLES).map(t => html`<details><summary>${t.label}</summary><table class="data"><thead><tr><th>ওজন (গ্রাম)</th><th>দৈনিক হার (%)</th></tr></thead><tbody>${t.rows.map(r => html`<tr><td>${r[4] ?? `${bn(r[0])}–${bn(r[1])}`}</td><td>${bn(r[2])}${r[3] > r[2] ? `–${bn(r[3])}` : ''}</td></tr>`)}</tbody></table><p>${t.meals}</p><p class="muted">${t.note}</p>${refList(t.refs)}</details>`)}</section>
    <section><h2>আরও</h2>${links([{ to: 'ingredients', title: 'খাদ্য উপাদানের পুষ্টি' }, { to: 'livefood', title: 'জীবন্ত খাদ্য' }, { to: 'r/formulas', title: 'আমার ফর্মুলা' }, { to: 'stock', title: 'খাদ্যের মজুদ' }])}</section>` };
}
export async function ingredients() {
  const mine = await DB.all('ingredients');
  return { title: 'খাদ্য উপাদান', body: html`${back('feed', 'খাদ্য ও পুষ্টি')}<h1>খাদ্য উপাদানের পুষ্টি</h1><p>শুষ্ক পদার্থের ভিত্তিতে গড় মান। আপনার কেনা উপাদানের মান আলাদা হতে পারে।</p><div class="scroll"><table class="data"><thead><tr><th>উপাদান</th><th class="n">শুষ্ক পদার্থ %</th><th class="n">আমিষ %</th><th class="n">চর্বি %</th><th class="n">আঁশ %</th></tr></thead><tbody>${[...INGREDIENTS, ...mine].map(x => html`<tr><td>${x.name}${x.sure === false ? html`<br><small class="unverified">শুধু সারাংশ থেকে, লেবেল মিলিয়ে নিন</small>` : ''}${x.source ? html`<br><small>আমার তথ্য: ${x.source}</small>` : ''}</td><td class="n">${bn(x.dm)}</td><td class="n">${bn(x.cp)}</td><td class="n">${bn(x.fat)}</td><td class="n">${bn(x.fibre)}</td></tr>`)}</tbody></table></div><p class="row"><a class="btn" href="#/edit/ingredients/new">নিজের উপাদান যোগ করুন</a><a class="btn ghost" href="#/calc/formula">ফর্মুলা হিসাব</a></p>${refList([...new Set(INGREDIENTS.flatMap(x => x.refs))])}` };
}
export async function livefood([id]) {
  const x = LIVE_FOODS.find(l => l.id === id);
  if (id && !x) return missing('এই জীবন্ত খাদ্য');
  if (x) return { title: x.title, body: html`${back('livefood', 'জীবন্ত খাদ্য')}<h1>${x.title}</h1><p class="muted">${x.en}. ${x.water}</p>${badge(x.refs)}${warn(LIVE_FOOD_WARNING)}${sec('পরিচিতি', x.what)}${sec('কেন দরকার', x.why)}<dl class="facts">${[['stage', 'কোন বয়সে'], ['vessel', 'পাত্র'], ['needs', 'পানি'], ['starter', 'স্টার্টার'], ['medium', 'মাধ্যম বা খাদ্য'], ['inoc', 'বীজের পরিমাণ'], ['grow', 'বৃদ্ধির অবস্থা']].map(([k, l]) => html`<div><dt>${l}</dt><dd>${x[k]}</dd></div>`)}</dl>${sec('প্রস্তুতি ও ধাপ', listOf(x.how, 'ol'))}${sec('প্রতিদিন দেখুন', listOf(x.check))}${sec('আহরণ', x.harvest)}${sec('সংরক্ষণ', x.store)}${sec('দূষণ চেনা', x.bad)}${sec('সমস্যা হলে', listOf(x.trouble))}${sec('তথ্যের সীমা', x.gap)}${links([x.calc && { to: `calc/${x.calc}`, title: CALC[x.calc].title }, { to: 'edit/cultures/new', title: 'কালচারের রেকর্ড লিখুন' }].filter(Boolean))}${refList(x.refs)}` };
  return { title: 'জীবন্ত খাদ্য', body: html`${back('feed', 'খাদ্য ও পুষ্টি')}<h1>জীবন্ত খাদ্য উৎপাদন</h1>${warn(LIVE_FOOD_WARNING)}${links(LIVE_FOODS.map(l => ({ to: `livefood/${l.id}`, title: l.title, text: l.water })))}${sec('অন্য জীবন্ত খাদ্য', LIVE_FOOD_OTHERS)}<p class="row"><a class="btn" href="#/r/cultures">আমার কালচার</a></p>` };
}
export async function shrimp() {
  return { title: 'চিংড়ি চাষ', body: html`<h1>চিংড়ি চাষ</h1>${warn('মাছের পানির মান, খাদ্যের হার ও ওষুধ চিংড়িতে ব্যবহার করবেন না।')}<section><h2>পাঠ</h2>${links(LESSONS.filter(l => l.mod === 'shrimp').map(l => ({ to: `lesson/${l.id}`, title: l.title })))}</section><section><h2>চিংড়ির হিসাব</h2>${links(CALCS.filter(c => c.group === 'shrimp').map(c => ({ to: `calc/${c.id}`, title: c.title, text: c.use })))}</section><section><h2>চিংড়ির প্রজাতি</h2>${links(SPECIES.filter(s => s.group === 'shrimp').map(s => ({ to: `species/${s.id}`, title: s.bn, text: s.sci })))}</section><section><h2>রোগ</h2>${links(DISEASES.filter(d => d.host.includes('চিংড়ি')).map(d => ({ to: `disease/${d.id}`, title: d.title })))}</section><section><h2>ঘেরের রেকর্ড</h2>${links([{ to: 'ponds', title: 'ঘেরের ডায়েরি' }, { to: 'edit/waterTests/new', title: 'পানি পরীক্ষা লিখুন' }, { to: 'edit/samplings/new', title: 'নমুনা ওজন লিখুন' }])}</section>` };
}
export async function modern() {
  return { title: 'আধুনিক চাষ', body: html`<h1>আধুনিক ও জৈব চাষ</h1>${['biofloc', 'ras', 'organic', 'algae', 'probiotic'].map(m => html`<section><h2>${MODULES[m][0]}</h2>${links([...LESSONS.filter(l => l.mod === m).map(l => ({ to: `lesson/${l.id}`, title: l.title })), ...(m === 'biofloc' ? [{ to: 'calc/cn', title: 'C:N অনুপাত হিসাব' }, { to: 'r/biofloc', title: 'বায়োফ্লক ডায়েরি' }] : [])])}</section>`)}` };
}

/* ---------- assistant ---------- */
export async function assistant(_, q) {
  const text = q.get('q') ?? '', a = text ? answer(text) : null;
  return { title: 'সহকারী', body: html`<h1>প্রশ্ন করুন</h1><p>এই সহকারী ফোনের ভেতরের তথ্য থেকে উত্তর খুঁজে দেয়। এটি অনলাইন এআই নয়, নতুন তথ্য বানায় না এবং রোগ নির্ণয় করে না।</p><form id="askf"><label class="field"><span>আপনার প্রশ্ন</span><textarea id="aq" rows="2">${text}</textarea></label><button class="btn">উত্তর দেখুন</button></form>
    ${text && (a ? html`<article class="answer"><h2>${a.title}</h2>${!a.sure && html`<p class="muted">সবচেয়ে কাছের পাতাটি দেখানো হচ্ছে। প্রশ্নের সঙ্গে না মিললে অন্যভাবে লিখুন।</p>`}${SECTIONS.map(([k, l]) => { const v = [a[k]].flat().filter(Boolean); return html`<section><h3>${l}</h3>${v.length ? listOf(v) : html`<p class="unverified">এই অংশে যাচাই করা তথ্য নেই।</p>`}</section>`; })}<section><h3>তথ্যের উৎস</h3>${refList(a.refs, true)}</section>${links(a.links.map(to => ({ to, title: 'পুরো পাতা পড়ুন', text: titleOf(to) })))}${a.related.length ? html`<h3>আরও দেখুন</h3>${links(a.related)}` : ''}</article>` : empty('এই প্রশ্নের যাচাই করা উত্তর অ্যাপে নেই। অন্য শব্দে লিখুন, অথবা উপজেলা মৎস্য কর্মকর্তাকে জিজ্ঞেস করুন।', 'learn', 'পাঠ দেখুন'))}
    <section><h2>যেমন প্রশ্ন করতে পারেন</h2><ul class="links">${SAMPLES.map(s => html`<li><a href="#/assistant?q=${encodeURIComponent(s)}"><b>${s}</b></a></li>`)}</ul></section>`,
    after: root => root.querySelector('#askf').addEventListener('submit', e => { e.preventDefault(); const v = root.querySelector('#aq').value.trim(); if (v) location.hash = `#/assistant?q=${encodeURIComponent(v)}`; }) };
}
const PAGE = { protocols: 'প্রজনন প্রোটোকল', screen: 'লক্ষণ মিলিয়ে দেখুন', water: 'পানির মান', safety: 'ওষুধ ও রাসায়নিক' };
function titleOf(to) {
  const [k, id] = to.split('/');
  return { lesson: LESSON[id]?.title, calc: CALC[id]?.title, emergency: EMERGENCIES.find(x => x.id === id)?.title, water: WATER.find(x => x.id === id)?.title, species: SPECIES_BY_ID[id]?.bn, disease: DISEASES.find(x => x.id === id)?.title, livefood: LIVE_FOODS.find(x => x.id === id)?.title }[k] ?? PAGE[k] ?? '';
}

/* ---------- references and content review ---------- */
export async function refs() {
  const used = id => [...LESSONS, ...SPECIES, ...WATER, ...EMERGENCIES, ...DISEASES, ...LIVE_FOODS, ...CHEMICALS, ...PROTOCOLS, ...CALCS].filter(x => x.refs?.includes(id)).length;
  return { title: 'তথ্যের উৎস', body: html`<h1>তথ্যের উৎস</h1><p>মান A: ${GRADE.A.label}। B: ${GRADE.B.label}। C: ${GRADE.C.label}। লিংক খুলতে ইন্টারনেট লাগবে।</p>${['A', 'B', 'C'].map(g => html`<section><h2>মান ${g}</h2><ol class="reflist">${Object.keys(REFS).filter(k => REFS[k].grade === g).map(k => html`${refItem(k)}<p class="muted">${bn(used(k))}টি পাতায় ব্যবহৃত</p>`)}</ol></section>`)}` };
}
export async function reviewPage() {
  const rows = await DB.all('reviews');
  const items = [...LESSONS.filter(l => l.high).map(l => [`lesson/${l.id}`, l.title, `lesson/${l.id}`]), ...PROTOCOLS.map(p => [`protocol/${p.id}`, `${SPECIES_BY_ID[p.speciesId].bn}: ${p.agent}`, 'protocols']), ...CALCS.filter(c => c.risk).map(c => [`calc/${c.id}`, c.title, `calc/${c.id}`]), ...DISEASES.map(d => [`disease/${d.id}`, d.title, `disease/${d.id}`]), ['safety', 'ওষুধ ও রাসায়নিক', 'safety']];
  const last = id => rows.filter(r => r.contentId === id).sort((a, b) => (a.date < b.date ? 1 : -1))[0], done = items.filter(([id]) => last(id)?.verdict === 'সঠিক').length;
  return { title: 'বিষয়বস্তু পর্যালোচনা', body: html`${back('settings', 'সেটিংস')}<h1>বিষয়বস্তু পর্যালোচনা</h1><p>প্রজনন, ওষুধ, রোগ ও খাদ্য ফর্মুলার পাতাগুলো একজন মৎস্য বিশেষজ্ঞের দেখা দরকার। ${bn(items.length)}টির মধ্যে ${bn(done)}টি “সঠিক” বলা হয়েছে।</p><table class="data"><thead><tr><th>পাতা</th><th>অবস্থা</th></tr></thead><tbody>${items.map(([id, t, to]) => { const r = last(id); return html`<tr><td><a href="#/${to}">${t}</a></td><td>${r ? `${r.verdict}, ${r.reviewer}, ${bnDate(r.date)}` : html`<a href="#/edit/reviews/new?contentId=${id}">বাকি: লিখুন</a>`}</td></tr>`; })}</tbody></table>
    <section><h2>উৎস ছাড়া পাতা</h2>${links([...LESSONS.filter(l => !l.refs.length).map(l => ({ to: `lesson/${l.id}`, title: l.title })), ...DISEASES.filter(d => !d.refs.length).map(d => ({ to: `disease/${d.id}`, title: d.title })), ...LIVE_FOODS.filter(d => !d.refs.length).map(d => ({ to: `livefood/${d.id}`, title: d.title })), ...SPECIES.filter(s => !s.refs.length).map(s => ({ to: `species/${s.id}`, title: s.bn }))])}</section>` };
}
