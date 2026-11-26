// Charts drawn as inline SVG — no library, no network, nothing to load.
// donutChart(spend) shows where the month's money went; trendChart(months)
// shows income vs spending over six months.
import { CATEGORIES } from './data.js';
import { money } from './store.js';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function donutChart(spend) {
  const entries = CATEGORIES.map((c) => ({ ...c, value: spend[c.id] || 0 }))
    .filter((e) => e.value > 0)
    .sort((a, b) => b.value - a.value);
  const total = entries.reduce((s, e) => s + e.value, 0);
  const size = 220;
  const cx = size / 2;
  const cy = size / 2;
  const r = 78;
  const thickness = 34;
  if (total <= 0) {
    return `<svg class="donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="No spending this month">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e8e0d2" stroke-width="${thickness}"/>
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-center-amount">$0</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" class="donut-center-label">spent</text>
    </svg>`;
  }
  let angle = -Math.PI / 2;
  const arcs = entries.map((e) => {
    const frac = e.value / total;
    const a0 = angle;
    angle += frac * Math.PI * 2;
    const a1 = angle;
    const large = frac > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const gap = 0.012;
    const g0 = a0 + gap;
    const g1 = a1 - gap;
    const gx0 = cx + r * Math.cos(g0);
    const gy0 = cy + r * Math.sin(g0);
    const gx1 = cx + r * Math.cos(g1);
    const gy1 = cy + r * Math.sin(g1);
    return `<path d="M ${gx0.toFixed(1)} ${gy0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${gx1.toFixed(1)} ${gy1.toFixed(1)}" fill="none" stroke="${e.color}" stroke-width="${thickness}" stroke-linecap="butt"><title>${esc(e.label)}: ${money(e.value)} (${Math.round(frac * 100)}%)</title></path>`;
  });
  const legend = entries.map((e) => {
    const pct = Math.round((e.value / total) * 100);
    return `<li><span class="swatch" style="background:${e.color}"></span><span class="legend-label">${esc(e.label)}</span><span class="legend-value">${money(e.value)}</span><span class="legend-pct">${pct}%</span></li>`;
  }).join('');
  return `<div class="donut-wrap">
    <svg class="donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="Spending by category, ${money(total)} in total">
      ${arcs.join('')}
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-center-amount">${money(total)}</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" class="donut-center-label">spent</text>
    </svg>
    <ul class="legend">${legend}</ul>
  </div>`;
}

export function trendChart(months, totals) {
  // months: ['2026-06', ...] oldest first; totals: [{label, income, spending}]
  const width = 640;
  const height = 260;
  const padL = 56;
  const padB = 30;
  const padT = 14;
  const chartW = width - padL - 16;
  const chartH = height - padT - padB;
  const max = Math.max(1, ...totals.map((t) => Math.max(t.income, t.spending)));
  const top = Math.ceil(max / 1000) * 1000;
  const y = (v) => padT + chartH - (v / top) * chartH;
  const slot = chartW / totals.length;
  const barW = Math.min(34, slot / 3.4);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = top * f;
    return `<line x1="${padL}" y1="${y(v)}" x2="${width - 16}" y2="${y(v)}" class="grid-line"/>
      <text x="${padL - 8}" y="${y(v) + 4}" text-anchor="end" class="axis-label">$${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k</text>`;
  }).join('');
  const bars = totals.map((t, i) => {
    const cx = padL + slot * i + slot / 2;
    const incH = (t.income / top) * chartH;
    const expH = (t.spending / top) * chartH;
    return `<g>
      <rect x="${(cx - barW - 3).toFixed(1)}" y="${y(t.income).toFixed(1)}" width="${barW}" height="${incH.toFixed(1)}" rx="3" class="bar-income"><title>${esc(t.label)} income: ${money(t.income)}</title></rect>
      <rect x="${(cx + 3).toFixed(1)}" y="${y(t.spending).toFixed(1)}" width="${barW}" height="${expH.toFixed(1)}" rx="3" class="bar-spending"><title>${esc(t.label)} spending: ${money(t.spending)}</title></rect>
      <text x="${cx}" y="${height - 10}" text-anchor="middle" class="axis-label">${esc(t.label)}</text>
    </g>`;
  }).join('');
  return `<svg class="trend" viewBox="0 0 ${width} ${height}" role="img" aria-label="Income versus spending over six months">
    ${grid}
    ${bars}
  </svg>
  <p class="chart-key"><span><i class="key-dot key-income"></i>Income</span><span><i class="key-dot key-spending"></i>Spending</span></p>`;
}
