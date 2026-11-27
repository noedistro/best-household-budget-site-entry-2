// The Hearth Ledger — hand-written SVG charts (pure string builders, no DOM).
// Every chart is a plain SVG string the views drop into the page, so the
// screenshots show real figures and the site stays dependency-free.

const CATEGORY_COLORS = {
  groceries: '#2e7d5b',
  housing: '#8a5a2b',
  transport: '#3a6ea5',
  utilities: '#d9a441',
  dining: '#c45b4a',
  kids: '#7a5fa8',
  health: '#4a9b8e',
  fun: '#d97b9b',
  clothing: '#6b8e4e',
  debt: '#b03a3a',
};

export function categoryColor(slug) {
  return CATEGORY_COLORS[slug] ?? '#888888';
}

function money(n) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// -- donut -----------------------------------------------------------------
// segments: [{ label, value, color }]. Draws an annular sector per segment.
export function donut(segments, size = 220) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const cx = size / 2;
  const cy = size / 2;
  const outer = size / 2 - 4;
  const inner = outer * 0.62;
  let angle = -Math.PI / 2;
  const paths = [];
  for (const s of segments) {
    if (s.value <= 0) continue;
    const frac = s.value / total;
    const a0 = angle;
    const a1 = angle + frac * Math.PI * 2;
    const large = frac > 0.5 ? 1 : 0;
    const x0 = cx + outer * Math.cos(a0);
    const y0 = cy + outer * Math.sin(a0);
    const x1 = cx + outer * Math.cos(a1);
    const y1 = cy + outer * Math.sin(a1);
    const x2 = cx + inner * Math.cos(a1);
    const y2 = cy + inner * Math.sin(a1);
    const x3 = cx + inner * Math.cos(a0);
    const y3 = cy + inner * Math.sin(a0);
    paths.push(`<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${outer} ${outer} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} A ${inner} ${inner} 0 ${large} 0 ${x3.toFixed(1)} ${y3.toFixed(1)} Z" fill="${s.color}"><title>${s.label}: ${money(s.value)}</title></path>`);
    angle = a1;
  }
  const legend = segments.map((s) => `<li><span class="swatch" style="background:${s.color}"></span>${s.label} — ${money(s.value)}</li>`).join('');
  return `<div class="chart-wrap"><svg class="donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="Spending by category">${paths.join('')}<text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-centre">${money(total)}</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="donut-sub">spent</text></svg><ul class="legend">${legend}</ul></div>`;
}

// -- bars ------------------------------------------------------------------
// items: [{ label, value }]. A vertical bar chart with value labels.
export function bars(items, width = 560, height = 220) {
  const max = Math.max(...items.map((d) => d.value), 1);
  const pad = { top: 24, right: 8, bottom: 28, left: 8 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const slot = innerW / items.length;
  const barW = Math.min(48, slot * 0.62);
  const parts = [];
  items.forEach((d, i) => {
    const h = (d.value / max) * innerH;
    const x = pad.left + i * slot + (slot - barW) / 2;
    const y = pad.top + innerH - h;
    parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" fill="#2e7d5b" rx="3"><title>${d.label}: ${money(d.value)}</title></rect>`);
    parts.push(`<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" class="bar-value">${money(d.value)}</text>`);
    parts.push(`<text x="${(x + barW / 2).toFixed(1)}" y="${(height - 8).toFixed(1)}" text-anchor="middle" class="bar-label">${d.label}</text>`);
  });
  return `<svg class="bars" viewBox="0 0 ${width} ${height}" role="img" aria-label="Monthly spending bars">${parts.join('')}</svg>`;
}

// -- line ------------------------------------------------------------------
// points: [{ label, value }]. A line chart with dots and value labels.
// cls: the SVG's class (the tests look for payoff-curve and trend-line).
export function lineChart(points, cls, width = 560, height = 220, unit = '') {
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = { top: 24, right: 16, bottom: 28, left: 44 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const stepX = points.length > 1 ? innerW / (points.length - 1) : 0;
  const at = (i, v) => {
    const x = pad.left + i * stepX;
    const y = pad.top + innerH - ((v - min) / span) * innerH;
    return [x, y];
  };
  const line = points.map((p, i) => {
    const [x, y] = at(i, p.value);
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  const dots = points.map((p, i) => {
    const [x, y] = at(i, p.value);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#b03a3a"><title>${p.label}: ${p.value}${unit}</title></circle>`;
  }).join('');
  const labels = points.map((p, i) => {
    const [x, y] = at(i, p.value);
    return `<text x="${x.toFixed(1)}" y="${(y - 10).toFixed(1)}" text-anchor="middle" class="line-value">${p.value}${unit}</text><text x="${x.toFixed(1)}" y="${(height - 8).toFixed(1)}" text-anchor="middle" class="bar-label">${p.label}</text>`;
  }).join('');
  const lo = `<text x="8" y="${(pad.top + innerH).toFixed(1)}" class="axis-label">${min}${unit}</text>`;
  const hi = `<text x="8" y="${(pad.top + 6).toFixed(1)}" class="axis-label">${max}${unit}</text>`;
  return `<svg class="${cls}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Line chart">${lo}${hi}<path d="${line}" fill="none" stroke="#b03a3a" stroke-width="2.5" />${dots}${labels}</svg>`;
}

// -- payoff curve ----------------------------------------------------------
// The debt balance path (history) plus a dashed projection to debt-free.
// history: [{ label, close }], projection: [{ label, close }].
export function payoffCurve(history, projection, width = 560, height = 220) {
  const all = [...history, ...projection];
  const values = all.map((p) => p.close);
  const min = 0;
  const max = Math.max(...values);
  const pad = { top: 24, right: 16, bottom: 28, left: 52 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const stepX = all.length > 1 ? innerW / (all.length - 1) : 0;
  const at = (i, v) => {
    const x = pad.left + i * stepX;
    const y = pad.top + innerH - ((v - min) / (max - min || 1)) * innerH;
    return [x, y];
  };
  const pathFor = (pts, offset, dashed) => {
    const d = pts.map((p, j) => {
      const [x, y] = at(offset + j, p.close);
      return `${j === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
    return `<path d="${d}" fill="none" stroke="#b03a3a" stroke-width="2.5" ${dashed ? 'stroke-dasharray="6 4"' : ''} />`;
  };
  const dots = history.map((p, i) => {
    const [x, y] = at(i, p.close);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#b03a3a"><title>${p.label}: ${money(p.close)}</title></circle>`;
  }).join('');
  const labels = all.map((p, i) => {
    const [x, y] = at(i, p.close);
    return `<text x="${x.toFixed(1)}" y="${(y - 10).toFixed(1)}" text-anchor="middle" class="line-value">${money(p.close)}</text><text x="${x.toFixed(1)}" y="${(height - 8).toFixed(1)}" text-anchor="middle" class="bar-label">${p.label}</text>`;
  }).join('');
  const lo = `<text x="8" y="${(pad.top + innerH).toFixed(1)}" class="axis-label">$0</text>`;
  // No high axis label: the first point's own value label sits there, and
  // the two would print on top of each other.
  // The projection starts at the last history point so the dashed line
  // connects, then steps on to the projection points.
  const projLine = [history[history.length - 1], ...projection].map((p, j) => {
    const [x, y] = at(history.length - 1 + j, p.close);
    return `${j === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  return `<svg class="payoff-curve" viewBox="0 0 ${width} ${height}" role="img" aria-label="Debt balance curve">${lo}${pathFor(history, 0, false)}<path d="${projLine}" fill="none" stroke="#b03a3a" stroke-width="2.5" stroke-dasharray="6 4" />${dots}${labels}</svg>`;
}

// -- progress bar ----------------------------------------------------------
export function progressBar(pct) {
  const p = Math.max(0, Math.min(100, pct));
  return `<div class="progress" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill" style="width:${p}%"></div></div>`;
}
