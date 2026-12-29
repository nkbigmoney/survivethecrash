// Builds public/data/*.json from the source files in .cache/. See "Rebuilding the data" in the README.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { CRASHES } from '../src/crashes.ts';
const C = new URL('../.cache/', import.meta.url), rd = f => readFileSync(new URL(f, C), 'utf8'), iso = s => s.length === 8 ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}` : s;
/** First table of a French data library file: daily percent returns by date. */
const french = f => { const t = rd(f).split(/\r?\n/), at = t.findIndex(l => /^\s*,/.test(l)), head = t[at].split(',').slice(1).map(s => s.trim()), m = new Map(); for (let i = at + 1; /^\s*\d{8}/.test(t[i] ?? ''); i++) { const [d, ...v] = t[i].split(','); m.set(iso(d.trim()), Object.fromEntries(head.map((h, k) => [h, +v[k] / 100]))); } return m; };
const series = f => rd(f).trim().split(/\r?\n/).slice(1).map(l => l.split(',')).filter(r => r[1] && r[1] !== '.').map(r => [r[0].length === 7 ? r[0] + '-01' : r[0], +r[1]]);
const ms = d => Date.parse(d.length === 7 ? d + '-01' : d), at = (s, d, smooth) => { const t = ms(d); let i = s.findIndex(r => ms(r[0]) > t); if (i < 0) return s.at(-1)[1]; if (!i) return s[0][1]; if (!smooth) return s[i - 1][1]; const a = s[i - 1], b = s[i]; return a[1] + (b[1] - a[1]) * (t - ms(a[0])) / (ms(b[0]) - ms(a[0])); };
const ind = french('ind12.csv'), ff = french('ff3.csv'), jp = french('japan.csv'), ten = series('DGS10.csv'), long = series('LTGOVTBD.csv'), gold = series('gold.csv'), paper = series('paper.csv');
const sh = rd('shiller.csv').trim().split('\n').slice(1).map(l => { const r = l.split(','); return { d: r[0].slice(0, 7), p: +r[1], div: +r[2], cpi: +r[4], y: +r[5], real: +r[6] }; });
/** Price of a 10-year bond with coupon c after dt years, when the yield is y. */
const bond = (c, y, dt) => { const n = 20, h = y / 2, g = (1 + h) ** -n; return (c / 2 * (1 - g) / h + g) * (1 + h) ** (2 * dt); }, yieldOn = d => (d >= '1962-01-02' ? at(ten, d) : at(long, d, true)) / 100;
const r5 = x => Math.round(x * 1e5);
// A total return index for the whole market, to say how long each crash took to win back.
const days = [...ff.keys()], tr = []; { let v = 1; for (const d of days) tr.push(v *= 1 + ff.get(d)['Mkt-RF'] + ff.get(d).RF); }
const mtr = []; { let v = 1; sh.forEach((r, i) => { if (i) v *= (r.p + (r.div || 0) / 12) / sh[i - 1].p; mtr.push(v); }); }
mkdirSync(new URL('../public/data/', import.meta.url), { recursive: true }); const facts = {};
for (const c of CRASHES) {
  let dates, out, all, idx;
  if (c.monthly) { const a = sh.findIndex(r => r.d === c.from), b = sh.findIndex(r => r.d === c.to), rows = sh.slice(a, b + 1); dates = rows.map(r => r.d); all = sh.map(r => r.d); idx = mtr;
    const prev = i => rows[Math.max(0, i - 1)];
    out = { mkt: rows.map((r, i) => i ? r5((r.p + r.div / 12) / prev(i).p - 1) : 0), rf: rows.map((r, i) => i ? r5(at(paper, prev(i).d) / 1200) : 0), bond: rows.map((r, i) => i ? r5(bond(prev(i).y / 100, r.y / 100, 1 / 12) - 1) : 0), gold: rows.map((r, i) => i ? r5(at(gold, r.d) / at(gold, prev(i).d) - 1) : 0) };
  } else { dates = days.filter(d => d >= c.from && d <= c.to); all = days; idx = tr; const p = i => dates[Math.max(0, i - 1)], f = fn => dates.map((d, i) => i ? r5(fn(d, p(i))) : 0);
    out = { mkt: f(d => ff.get(d)['Mkt-RF'] + ff.get(d).RF), rf: f(d => ff.get(d).RF), bond: f((d, q) => bond(yieldOn(q), yieldOn(d), (ms(d) - ms(q)) / 31557600000) - 1), gold: f((d, q) => at(gold, d, true) / at(gold, q, true) - 1) };
    for (const s of c.sectors) out[s] = f(d => { const v = ind.get(d)[s]; if (v < -.9) throw Error('missing ' + s + d); return v; });
    if (c.tokyo) { out.tokyo = dates.map((d, i) => { const r = jp.get(d), v = r ? r['Mkt-RF'] + r.RF : 0; return i ? r5(v) : 0; }); } }
  const a = all.indexOf(dates[0]), b = all.indexOf(dates.at(-1)); let top = a, low = a, best = 0; { let hi = a; for (let i = a; i <= b; i++) { if (idx[i] > idx[hi]) hi = i; const f = 1 - idx[i] / idx[hi]; if (f > best) { best = f; top = hi; low = i; } } }
  let back = low; while (back < idx.length && idx[back] < idx[top]) back++;
  facts[c.id] = { fall: Math.round(best * 1000) / 10, top: all[top], low: all[low], back: all[back] ?? null, days: dates.length };
  const ev = c.events.map(e => { const i = dates.findIndex(d => d >= e[0]); if (i < 0) throw Error(`${c.id}: ${e[0]} is after the end`); return [i, e[0] === dates[i] ? '' : dates[i]]; }), t0 = ms(dates[0]);
  writeFileSync(new URL(`../public/data/${c.id}.json`, import.meta.url), JSON.stringify({ d0: dates[0], t: dates.map(d => Math.round((ms(d) - t0) / 864e5)), ev: ev.map(e => e[0]), r: out }));
  console.log(c.id, dates[0], dates.at(-1), dates.length, 'fall', facts[c.id].fall, facts[c.id].top, facts[c.id].low, 'back', facts[c.id].back, 'bond', (out.bond.reduce((v, r) => v * (1 + r / 1e5), 1)).toFixed(2), 'gold', out.gold.reduce((v, r) => v * (1 + r / 1e5), 1).toFixed(2), 'mkt', out.mkt.reduce((v, r) => v * (1 + r / 1e5), 1).toFixed(2));
  c.events.forEach((e, k) => { if (ev[k][1]) console.log('   moved', e[0], '->', ev[k][1], e[1]); });
}
writeFileSync(new URL('../src/facts.json', import.meta.url), JSON.stringify(facts, null, 1));
writeFileSync(new URL('../src/line.json', import.meta.url), JSON.stringify(sh.map(r => +r.real.toPrecision(4)))); console.log('line', sh[0].d, sh.at(-1).d, sh.length);
