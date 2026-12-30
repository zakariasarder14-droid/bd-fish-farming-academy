// Small view helpers. html`` escapes every value unless it is itself html``.
import { REFS, GRADE, READ, weakest, CHECKED } from '../data/refs.js';
import { bn } from './calc.js';

class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const part = v => (v === null || v === undefined || v === false || v === true ? '' : Array.isArray(v) ? v.map(part).join('') : v instanceof Safe ? v.s : esc(v));
export const html = (s, ...v) => new Safe(s.reduce((x, y, i) => x + part(v[i - 1]) + y));

export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
export const bnDate = s => (s ? new Date(`${s.slice(0, 10)}T00:00`).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const money = v => `${v < 0 ? '−' : ''}৳${bn(Math.abs(v), 0)}`;

let toastTimer;
export function toast(text, bad = false) {
  const el = document.getElementById('toast');
  el.textContent = text; el.className = bad ? 'show bad' : 'show';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.className = ''; }, bad ? 6000 : 3000);
}

export function ask(title, text, yes = 'হ্যাঁ', danger = false) {
  return new Promise(done => {
    const d = document.createElement('dialog');
    d.innerHTML = html`<h2>${title}</h2><p>${text}</p><form method="dialog" class="row"><button value="no" class="btn ghost">না, থাক</button><button value="yes" class="btn ${danger ? 'danger' : ''}">${yes}</button></form>`;
    d.addEventListener('close', () => { d.remove(); done(d.returnValue === 'yes'); });
    document.body.append(d); d.showModal();
  });
}

/** The Android app (android/MainActivity.java) saves files and prints through this object. It is absent in a browser. */
export const phone = window.AndroidApp;

/** Saves a text file. Resolves to false only when the phone user cancels or the file cannot be written. */
export function download(name, text, type) {
  if (phone) return new Promise(done => { window.androidSaved = done; phone.save(name, type.split(';')[0], text); });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return Promise.resolve(true);
}

export const badge = refs => { if (refs?.length && refs.every(x => x === 'definition')) return html`<span class="grade gA">গাণিতিক সূত্র</span>`; const g = weakest(refs); return html`<span class="grade g${g}" title="প্রমাণের মান">${g}: ${GRADE[g].label}</span>`; };

export function refList(ids, open = false) {
  if (!ids?.length) return html`<p class="unverified">এই বিষয়ের যাচাই করা উৎস এখনও যোগ হয়নি।</p>`;
  return html`<details class="refs" ${open ? html`open` : ''}><summary>তথ্যের উৎস (${bn(ids.length)}টি)</summary><ol>${ids.map(id => refItem(id))}</ol></details>`;
}
export function refItem(id) {
  const r = REFS[id];
  return html`<li id="ref-${id}"><b>${r.title}</b><br>${r.author}${r.author ? ', ' : ''}${r.publisher}${r.year ? `, ${r.year}` : ''}.
    ${r.section && html`অংশ: ${r.section}.`} ${r.url && html`<a href="${r.url}" target="_blank" rel="noopener">উৎস খুলুন</a>`}
    <br><small>মান ${r.grade}. ${READ[r.read]}. দেখা হয়েছে ${bnDate(CHECKED)}।</small></li>`;
}

export const listOf = (items, tag = 'ul') => (items?.length ? html`<${new Safe(tag)}>${items.map(x => html`<li>${x}</li>`)}</${new Safe(tag)}>` : '');
export const warn = text => html`<p class="warn"><b>সতর্কতা:</b> ${text}</p>`;
export const links = items => html`<ul class="links">${items.map(x => html`<li><a href="#/${x.to}"><b>${x.title}</b>${x.text && html`<span>${x.text}</span>`}</a></li>`)}</ul>`;
export const empty = (text, to, label) => html`<div class="empty"><p>${text}</p>${to && html`<a class="btn" href="#/${to}">${label}</a>`}</div>`;
export const unknown = html`<span class="unverified">যাচাই করা তথ্য নেই</span>`;
export const back = (to, label) => html`<a class="back" href="#/${to}">${label}</a>`;
