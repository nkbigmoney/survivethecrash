// Challenges: a run packed into a link has to come out the same, and a bad link must never get in.
import { readFileSync } from 'node:fs'; import { expect, test } from 'vitest';
import { duel, fromRun, matched, pack, sketch, trace, unpack, type Rival } from '../src/challenge.ts'; import { CRASHES } from '../src/crashes.ts'; import { POOL } from '../src/daily.ts'; import * as G from '../src/engine.ts'; import { RULES } from '../src/prefs.ts';
const data = (id: string): G.Data => JSON.parse(readFileSync(`public/data/${id}.json`, 'utf8'));
/** A run with some trading in it, so the line isn't just the market's. */
function run(id: string, size = 1, blind = false, rules: string[] = []) { const c = G.sized(CRASHES.find(x => x.id === id)!, size), d = data(id), s = G.begin(c, d, blind); s.rules = rules; const st = G.assets(c).filter(G.isStock); while (!s.over) { if (s.i % 60 === 9) for (const a of st) G.trade(c, d, s, a, s.i % 120 === 9 ? 0 : (s.cash + s.own[a]) / st.length); G.step(c, d, s); } return { c, d, s }; }

test('every crash survives the trip through a link, and the line keeps its shape', () => {
  let longest = 0;
  for (const [k, { id }] of CRASHES.entries()) {
    const blind = k % 2 === 1 && POOL.some(p => p.id === id), rules = RULES.map(r => r[0]).filter((_, i) => k >> i & 1), { c, d, s } = run(id, k % 3, blind, rules), r = fromRun(c, d, s, 'Løng Winter & 🐻 Trust'), link = pack(r), back = unpack(link)!; longest = Math.max(longest, link.length);
    expect(link).toMatch(/^[\w-]+$/); expect(back, id).not.toBeNull(); expect({ ...back, line: 0, unit: 0, worst: 0 }).toEqual({ ...r, line: 0, unit: 0, worst: 0 }); expect(back.unit).toBeCloseTo(s.unit, 5); expect(back.worst).toBeCloseTo(s.worst, 3); expect(matched(back, r)).toBe(true); expect(pack(back)).toBe(link);
    const line = trace(back, d.t.length); expect(line.length).toBe(s.units.length); expect(line.at(-1)).toBeCloseTo(s.unit, 2); const off = line.map((v, i) => Math.abs(v - s.units[i])); expect(Math.max(...off), id).toBeLessThan(.05); expect(off.reduce((a, b) => a + b, 0) / off.length, id).toBeLessThan(.01);
  }
  expect(longest).toBeLessThan(400);
});
test('Black Monday still falls off a cliff', () => { const { c, d, s } = run('1987'); const hold = G.begin(c, d); while (!hold.over) G.step(c, d, hold); const line = trace(unpack(pack(fromRun(c, d, hold, '')))!, d.t.length), i = d.r.mkt.indexOf(Math.min(...d.r.mkt)); expect(line[i] / line[i - 1] - hold.units[i] / hold.units[i - 1]).toBeLessThan(.01); expect(line[i] / line[i - 1]).toBeLessThan(.92); expect(s.i).toBeGreaterThan(5); });
test('broken, cut off and changed links are refused', () => {
  const { c, d, s } = run('2008'), link = pack(fromRun(c, d, s, 'Rainy Day Trust'));
  for (const bad of [undefined, null, 5, '', 'hello', '<img src=x>', link + 'A', link + '.', 'x'.repeat(5000), link.toLowerCase()]) expect(unpack(bad)).toBeNull();
  for (let n = 0; n < link.length; n++) expect(unpack(link.slice(0, n))).toBeNull();
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; let same = 0;
  for (let n = 0; n < link.length; n++) for (const x of ['A', 'z', '7', '_']) { const t = link.slice(0, n) + x + link.slice(n + 1); if (t === link) continue; const r = unpack(t); if (r) { same++; expect({ ...r }).toEqual(unpack(link)); } } expect(same).toBeLessThan(5); // the last letter has spare bits
  let seed = 7; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647; for (let i = 0; i < 4000; i++) expect(unpack(Array.from({ length: 20 + rnd() * 300 | 0 }, () => abc[rnd() * 64 | 0]).join(''))).toBeNull();
});
test('a link with a right checksum but impossible contents is refused', () => {
  const { c, d, s } = run('2008'), r = fromRun(c, d, s, 'x'), no = (x: Partial<Rival>) => expect(unpack(pack({ ...r, ...x })), JSON.stringify(x).slice(0, 80)).toBeNull();
  no({ id: '1999' }); no({ size: 3 }); no({ over: 'clients', stars: 2 }); no({ daily: 20800 }); no({ line: [[0, 1]] }); no({ line: [[0, 1], [0, 1]] }); no({ line: [[3, 1], [9, 1]] }); no({ id: '1873', blind: true }); no({ blind: true, daily: 20800, size: 2 });
  expect(unpack(pack({ ...r, blind: true, daily: 20800 }))?.daily).toBe(20800); expect(unpack(pack({ ...r, name: 'a\u202eb\nc'.repeat(30) }))!.name.length).toBeLessThan(25);
});
test('staying open beats closing, then money, then lasting longer', () => {
  const end = (unit: number) => ({ over: 'end' as const, unit, day: 500 }), shut = (day: number, unit = .5) => ({ over: 'clients' as const, unit, day });
  expect(duel(end(.6), shut(400, .9))).toBe(1); expect(duel(shut(400, 2), end(.6))).toBe(-1); expect(duel(end(1.2), end(1.1))).toBe(1); expect(duel(end(1.10001), end(1.10002))).toBe(0); expect(duel(shut(300, .9), shut(301, .1))).toBe(-1); expect(duel(shut(9), shut(9))).toBe(0);
});
test('a sketch keeps the ends, stays in order and is never longer than asked', () => { for (const a of [[1, 1], [1, 1, 1, 1], Array.from({ length: 900 }, (_, i) => 1 + Math.sin(i / 9) / 4)]) { const l = sketch(a); expect(l[0]).toEqual([0, a[0]]); expect(l.at(-1)).toEqual([a.length - 1, a.at(-1)]); expect(l.length).toBeLessThanOrEqual(64); l.forEach(([i], k) => k && expect(i).toBeGreaterThan(l[k - 1][0])); } });
