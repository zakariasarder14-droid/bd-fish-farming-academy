// Single-series SVG charts with a hover or tap readout and a table view.
import { html } from './ui.js';
import { bn } from './calc.js';

const W = 640, H = 240, L = 72, R = 16, T = 16, B = 34;
let seq = 0;
const store = new Map();

function scale(min, max) {
  const span = max - min || Math.abs(max) || 1, raw = span / 4, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= raw);
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step || step, ticks = [];
  for (let v = lo; v <= hi + step / 1e6; v += step) ticks.push(v);
  return { lo, hi: hi === lo ? lo + step : hi, ticks };
}

const table = (points, unit, xLabel) => html`<details class="chart-table"><summary>সারণি দেখুন</summary><table><thead><tr><th>${xLabel}</th><th>${unit || 'মান'}</th></tr></thead><tbody>${points.map(p => html`<tr><td>${p.label}</td><td>${bn(p.value)}</td></tr>`)}</tbody></table></details>`;

/** points: [{ label, value, x? }]. x is a number (a date in ms) for even time spacing. */
export function lineChart(title, points, unit = '') {
  if (points.length < 2) return html`<figure class="chart"><figcaption>${title}</figcaption><p class="muted">${points.length ? `একটি মান আছে: ${bn(points[0].value)} ${unit}। রেখাচিত্রের জন্য আরও একটি রেকর্ড দিন।` : 'এখনও কোনো রেকর্ড নেই।'}</p></figure>`;
  const id = `c${++seq}`, vals = points.map(p => p.value), s = scale(Math.min(0, ...vals), Math.max(...vals));
  const xs = points.map((p, i) => p.x ?? i), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const px = i => L + (x1 === x0 ? i / (points.length - 1) : (xs[i] - x0) / (x1 - x0)) * (W - L - R), py = v => T + (s.hi - v) / (s.hi - s.lo) * (H - T - B);
  const at = points.map((p, i) => ({ ...p, cx: px(i), cy: py(p.value) }));
  store.set(id, { at, unit });
  return html`<figure class="chart" data-chart="${id}"><figcaption>${title}${unit && html` <span class="muted">(${unit})</span>`}</figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}, ${bn(points.length)}টি মান">
      ${s.ticks.map(t => html`<line class="grid" x1="${L}" x2="${W - R}" y1="${py(t)}" y2="${py(t)}"/><text x="${L - 8}" y="${py(t) + 4}" text-anchor="end">${bn(t)}</text>`)}
      <text x="${L}" y="${H - 8}">${points[0].label}</text><text x="${W - R}" y="${H - 8}" text-anchor="end">${points.at(-1).label}</text>
      <polyline class="line" points="${at.map(p => `${p.cx.toFixed(1)},${p.cy.toFixed(1)}`).join(' ')}"/>
      ${points.length <= 31 && at.map(p => html`<circle class="dot" cx="${p.cx}" cy="${p.cy}" r="4"/>`)}
      <g class="cursor" visibility="hidden"><line y1="${T}" y2="${H - B}"/><circle r="6"/></g>
    </svg><output class="readout" aria-live="polite">শেষ মান: ${bn(points.at(-1).value)} ${unit}</output>${table(points, unit, 'তারিখ')}</figure>`;
}

export function barChart(title, points, unit = '') {
  if (!points.length) return html`<figure class="chart"><figcaption>${title}</figcaption><p class="muted">এখনও কোনো রেকর্ড নেই।</p></figure>`;
  const max = Math.max(...points.map(p => p.value)) || 1;
  return html`<figure class="chart"><figcaption>${title}${unit && html` <span class="muted">(${unit})</span>`}</figcaption>
    <div class="bars">${points.map(p => html`<div class="bar" title="${p.label}: ${bn(p.value)} ${unit}"><span>${p.label}</span><i><b style="width:${Math.max(0.5, p.value / max * 100)}%"></b></i><em>${bn(p.value)}</em></div>`)}</div></figure>`;
}

/** One listener for every chart on the page. */
export function wireCharts(root) {
  root.addEventListener('pointermove', move); root.addEventListener('pointerdown', move);
}
function move(e) {
  const fig = e.target.closest?.('[data-chart]'), svg = fig?.querySelector('svg');
  if (!svg || !svg.contains(e.target)) return;
  const { at, unit } = store.get(fig.dataset.chart), box = svg.getBoundingClientRect(), x = (e.clientX - box.left) / box.width * W;
  const p = at.reduce((a, b) => (Math.abs(b.cx - x) < Math.abs(a.cx - x) ? b : a)), g = svg.querySelector('.cursor');
  g.setAttribute('visibility', 'visible');
  g.firstElementChild.setAttribute('x1', p.cx); g.firstElementChild.setAttribute('x2', p.cx);
  g.lastElementChild.setAttribute('cx', p.cx); g.lastElementChild.setAttribute('cy', p.cy);
  fig.querySelector('.readout').textContent = `${p.label}: ${bn(p.value)} ${unit}`;
}
