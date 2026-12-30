// Start-up, navigation and routing.
import { html, toast, phone } from './ui.js';
import { wireCharts } from './chart.js';
import { ROUTES, NAV, PARENT } from './routes.js';

const BOTTOM = ['', 'learn', 'ponds', 'calc'];
const main = document.getElementById('main'), side = document.getElementById('side'), bottom = document.getElementById('bottom'), scrim = document.getElementById('scrim');
side.innerHTML = html`${NAV.map(([k, l]) => html`<a href="#/${k}" data-k="${k}">${l}</a>`)}`;
bottom.innerHTML = html`${NAV.filter(([k]) => BOTTOM.includes(k)).map(([k, l]) => html`<a href="#/${k}" data-k="${k}">${l === 'পুকুর ডায়েরি' ? 'পুকুর' : l === 'ক্যালকুলেটর' ? 'হিসাব' : l}</a>`)}<button type="button" id="more" aria-expanded="false" aria-controls="side">আরও</button>`;
const more = document.getElementById('more');
const menu = open => { side.classList.toggle('open', open); scrim.hidden = !open; more.setAttribute('aria-expanded', String(open)); if (open) side.querySelector('a').focus(); };
more.onclick = () => menu(!side.classList.contains('open'));
scrim.onclick = () => menu(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && side.classList.contains('open')) { menu(false); more.focus(); } });
document.getElementById('skip').onclick = e => { e.preventDefault(); main.focus(); };

let turn = 0, first = true;
async function show() {
  const mine = ++turn, [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  menu(false);
  let page, key = '';
  try {
    const [k, ...rest] = path.split('/').map(decodeURIComponent); key = k;
    page = Object.hasOwn(ROUTES, key) ? await ROUTES[key](rest.filter(Boolean), new URLSearchParams(query)) : { title: 'পাওয়া যায়নি', body: html`<h1>পাতাটি পাওয়া যায়নি</h1><p><a class="btn" href="#/">হোমে যান</a></p>` };
  } catch (e) {
    console.error(e); page = { title: 'সমস্যা', body: html`<h1>পাতাটি খোলা যায়নি</h1><p>${e.message}</p><p>ব্রাউজারের private বা incognito জানালায় তথ্য রাখা বন্ধ থাকতে পারে। সাধারণ জানালায় খুলুন।</p><p><a class="btn" href="#/">হোমে যান</a></p>` };
  }
  if (mine !== turn) return; // a newer navigation has started
  const root = document.createElement('div'); root.className = page.wide ? 'page wide' : 'page'; root.innerHTML = page.body;
  main.replaceChildren(root); wireCharts(root); page.after?.(root);
  document.title = `${page.title} | মৎস্য চাষ একাডেমি`;
  const active = PARENT[key] ?? key;
  for (const a of document.querySelectorAll('#side a, #bottom a')) { if (a.dataset.k === active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  scrollTo(0, 0);
  if (!first) { const h = root.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  first = false;
}
addEventListener('hashchange', show);

const net = () => { document.getElementById('net').hidden = navigator.onLine; };
addEventListener('online', net); addEventListener('offline', net); net();
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.installPrompt = e; });
addEventListener('unhandledrejection', e => { console.error(e.reason); toast(`সমস্যা হয়েছে: ${e.reason?.message ?? ''}`, true); });

if ('serviceWorker' in navigator && !phone) { // the Android app already holds every file
  const had = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => toast(had ? 'নতুন সংস্করণ এসেছে। পরের বার খুললে চালু হবে।' : 'অ্যাপটি এখন ইন্টারনেট ছাড়াও চলবে।'));
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline copy not available:', e.message));
}
show();
