// Builds the scalability chart (users on the x-axis; p95 and requests/s in two stacked panels
// that share that axis) as an HTML/SVG file, from the *.steps.json files analyze-steps.js writes.
//
//   node make-chart.js out.html "Local=reports/local-scalability-results.json.steps.json" "Production=..."
//
// Render to PNG with the dataviz render script (400 px wide at 3x), e.g.
//   NODE_PATH=../node_modules node <skill>/scripts/render.js out.html out.png
const fs = require('fs');

const [out, ...specs] = process.argv.slice(2);
const COLORS = ['#257de0', '#f47230']; // categorical slots 1-2 (blue, orange)
const series = specs.map((s, i) => {
  const [name, file] = s.split('=');
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
  return { name, color: COLORS[i], points: rows.map((r) => ({ x: r.vus, p95: r.p95, rps: r.rps, err: r.errorRate })) };
});

const W = 400;
const H = 300;
const M = { l: 44, r: 74, t: 40 };
const PANEL_H = 88;
const GAP = 34;
const xs = [...new Set(series.flatMap((s) => s.points.map((p) => p.x)))].sort((a, b) => a - b);
const xMax = Math.max(...xs);
const x = (v) => M.l + (v / xMax) * (W - M.l - M.r);

function niceMax(v) {
  const step = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / step) * step;
}

function panel(top, key, label, limit) {
  const dataMax = Math.max(...series.flatMap((s) => s.points.map((p) => p[key])));
  const yMax = niceMax(Math.max(dataMax, limit || 0) * 1.05);
  const y = (v) => top + PANEL_H - (v / yMax) * PANEL_H;
  let g = '';
  for (const t of [0, yMax / 2, yMax]) {
    g += `<line x1="${M.l}" x2="${W - M.r}" y1="${y(t)}" y2="${y(t)}" stroke="var(--grid)" stroke-width="1"/>`;
    g += `<text x="${M.l - 6}" y="${y(t) + 3.5}" text-anchor="end" class="tick">${yMax < 10 ? +t.toFixed(1) : Math.round(t)}</text>`;
  }
  g += `<text x="${M.l}" y="${top - 8}" class="label">${label}</text>`;
  if (limit) {
    g += `<line x1="${M.l}" x2="${W - M.r}" y1="${y(limit)}" y2="${y(limit)}" stroke="var(--text-secondary)" stroke-width="1" stroke-dasharray="4 3"/>`;
    g += `<text x="${W - M.r + 4}" y="${y(limit) + 3.5}" class="tick">${limit} ms limit</text>`;
  }
  // Direct labels at the line ends, nudged apart if they would collide.
  const ends = series.map((s) => {
    const last = s.points[s.points.length - 1];
    return { s, yv: y(last[key]) };
  }).sort((a, b) => a.yv - b.yv);
  for (let i = 1; i < ends.length; i++) if (ends[i].yv - ends[i - 1].yv < 11) ends[i].yv = ends[i - 1].yv + 11;
  for (const s of series) {
    const pts = s.points.map((p) => `${x(p.x)},${y(p[key])}`).join(' ');
    g += `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round"/>`;
    for (const p of s.points) {
      const val = key === 'p95' ? `${Math.round(p.p95)} ms` : `${p.rps.toFixed(1)} req/s`;
      g += `<circle cx="${x(p.x)}" cy="${y(p[key])}" r="4" fill="${s.color}" stroke="var(--surface-1)" stroke-width="2"><title>${s.name}, ${p.x} users: ${val}, errors ${(p.err * 100).toFixed(2)}%</title></circle>`;
    }
  }
  for (const e of ends) {
    const last = e.s.points[e.s.points.length - 1];
    const val = key === 'p95' ? `${Math.round(last.p95)}` : last.rps.toFixed(1);
    if (!limit || Math.abs(e.yv - y(limit)) > 9) g += `<text x="${x(last.x) + 7}" y="${e.yv + 3.5}" class="end">${e.s.name} ${val}</text>`;
    else g += `<text x="${x(last.x) + 7}" y="${e.yv + 12}" class="end">${e.s.name} ${val}</text>`;
  }
  return g;
}

const top1 = M.t + 18;
const top2 = top1 + PANEL_H + GAP;
let svg = panel(top1, 'p95', 'p95 response time (ms)', 2000);
svg += panel(top2, 'rps', 'Throughput (requests/s)');
const axisY = top2 + PANEL_H;
for (const v of xs) svg += `<text x="${x(v)}" y="${axisY + 14}" text-anchor="middle" class="tick">${v}</text>`;
svg += `<text x="${(M.l + W - M.r) / 2}" y="${axisY + 28}" text-anchor="middle" class="label">Virtual users (held 3 min per level)</text>`;
const legend = series.map((s, i) => `<rect x="${M.l + i * 92}" y="${M.t - 18}" width="10" height="10" rx="2" fill="${s.color}"/><text x="${M.l + 14 + i * 92}" y="${M.t - 9}" class="tick">${s.name}</text>`).join('');

const html = `<style>body{margin:0}
.viz-root{--surface-1:#ffffff;--text-primary:#191919;--text-secondary:#666666;--grid:#e6e6e6;background:var(--surface-1);font-family:system-ui,Segoe UI,sans-serif;width:${W}px}
.viz-root .title{font-size:13px;font-weight:600;fill:var(--text-primary)}
.viz-root .label{font-size:10.5px;fill:var(--text-primary)}
.viz-root .tick{font-size:9.5px;fill:var(--text-secondary)}
.viz-root .end{font-size:9.5px;fill:var(--text-primary)}
</style>
<div class="viz-root"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="FireTrack p95 response time and throughput by number of virtual users">
<text x="${M.l}" y="16" class="title">FireTrack: p95 and throughput by user level</text>
${legend}
${svg}
</svg></div>`;
fs.writeFileSync(out, html);
console.log(`Wrote ${out}`);
