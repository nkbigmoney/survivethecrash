// Badges, the daily crash and drawing the chart's scale.
import { readFileSync } from 'node:fs'; import { expect, test, vi } from 'vitest';
import { BADGES, earned, fromRun } from '../src/badges.ts'; import { crashOf, POOL, today } from '../src/daily.ts'; import { CRASHES } from '../src/crashes.ts'; import { RULES } from '../src/prefs.ts'; import { ask } from '../src/asks.ts'; import * as G from '../src/engine.ts'; import { blank, cleanSave, mergeSaves, type Best } from '../src/merge.js';
const best = (stars: number): Best => ({ stars, got: [stars > 0, stars > 1, stars > 2], made: 0, mkt: 0, plays: 1 }), by = (id: string) => CRASHES.find(c => c.id === id)!, data = (id: string): G.Data => JSON.parse(readFileSync(`public/data/${id}.json`, 'utf8'));
const ids = (k: Parameters<typeof earned>[0]) => earned(k).map(b => b.id);
/** Plays a whole crash, always picking the answer clients like most. */
function run(id: string, each: (c: ReturnType<typeof by>, d: G.Data, s: G.State) => void = () => {}) { const c = by(id), d = data(id), s = G.begin(c, d); each(c, d, s); while (!s.over) { G.step(c, d, s); const k = d.ev.indexOf(s.i); if (k >= 0 && c.events[k][3]) { const opts = ask(c.events[k][3]!, k).opts.filter(o => !o.promise); G.choose(c, s, opts.sort((a, b) => (b.mood ?? 0) - (a.mood ?? 0))[0]); } if (!s.over) each(c, d, s); } return s; }

test('badges from results', () => {
  expect(ids(blank())).toEqual([]); expect(ids({ ...blank(), best: { 1929: best(0) } })).toEqual([]);
  expect(ids({ ...blank(), best: { 1929: best(3) }, blind: 1 })).toEqual(['open', 'full', 'great', 'sleuth']);
  const all = { ...blank(), best: Object.fromEntries(CRASHES.map(c => [c.id, best(1)])) }; expect(ids(all)).toEqual(['open', 'great', 'eras', 'ten', 'all']);
  expect(ids({ ...blank(), best: { 1987: { ...best(3), by: [0, 0, 3] } } })).toEqual(['open', 'full', 'giant', 'heavy']);
  expect(new Set(BADGES.map(b => b.id)).size).toBe(BADGES.length); for (const b of BADGES) expect(!!b.from).toBe(!b.run);
});
test('every badge that depends on a run can really be earned', () => {
  const got = new Set<string>();
  for (const id of ['1987', '1998', '2000', '2020', '2025']) for (const s of [
    run(id),
    run(id, (c, d, s) => { s.staff = Math.min(6, Math.floor(s.office / G.pay(c) / 3) + 3); if (G.canCall(d, s)) G.call(c, d, s); }),
    run(id, (c, d, s) => { if (s.i === 0) { G.borrow(c, s, G.maxLoan(c, s)); const st = G.assets(c).filter(G.isStock); for (const a of st) G.trade(c, d, s, a, s.own[a] + s.cash / st.length); } }),
    run(id, (c, d, s) => { if (s.i === 0) for (const a of G.assets(c)) G.trade(c, d, s, a, a === 'bond' ? 1e12 : 0); if (s.i === 1) G.trade(c, d, s, 'bond', 1e12); }),
    run(id, (c, d, s) => { s.rules = RULES.map(r => r[0]); }),
  ]) { s.daily = 1; for (const b of fromRun(s)) got.add(b); }
  expect([...got].sort()).toEqual(BADGES.filter(b => b.run).map(b => b.id).sort());
});
test('a run that closes early earns nothing', () => { const s = G.begin(by('2008'), data('2008')); s.over = 'clients'; s.trust = 99; s.unit = 2; s.mkt = .5; s.daily = 4; expect(fromRun(s)).toEqual([]); });
test('badges are cleaned and merged across devices', () => {
  expect(cleanSave({ badges: ['steady', 'steady', '<b>', 5, null, 'black'] })!.badges).toEqual(['black', 'steady']);
  expect(cleanSave({ best: {} })!.badges).toEqual([]);
  expect(mergeSaves({ ...blank(), badges: ['liked'] }, { ...blank(), badges: ['black'] }).badges).toEqual(['black', 'liked']);
  expect(mergeSaves({ ...blank(), since: 5 }, { ...blank(), badges: ['black'] }).badges).toEqual([]);
});
test('the daily crash is the same for everyone, uses every crash, and never repeats two days in a row', () => {
  expect(today(new Date(2026, 11, 29, 23, 59))).toBe(today(new Date(2026, 11, 29, 0, 1))); expect(today(new Date(2026, 11, 30))).toBe(today(new Date(2026, 11, 29)) + 1);
  const from = 20800, n = POOL.length; for (let i = 0; i < 2000; i++) { expect(crashOf(from + i)).toBe(crashOf(from + i)); expect(crashOf(from + i)).not.toBe(crashOf(from + i + 1)); }
  const start = Math.ceil(from / n) * n; for (let r = 0; r < 20; r++) expect(new Set(Array.from({ length: n }, (_, i) => crashOf(start + r * n + i))).size).toBe(n);
});
test('every event has its own day inside the crash, and every decision exists', () => {
  for (const c of CRASHES) { const d = data(c.id); expect(d.ev.length).toBe(c.events.length); expect(new Set(d.ev).size).toBe(d.ev.length); d.ev.forEach((i, k) => { expect(i).toBeGreaterThan(0); expect(i).toBeLessThan(d.t.length); const kind = c.events[k][3]; if (kind) { expect(ask(kind, k).opts.length).toBeGreaterThan(1); expect(i).toBeLessThan(d.t.length - 1); } }); }
});
test('only a whole saved game can be picked up again', async () => {
  const load = async (game: unknown) => { const all = JSON.stringify({ best: {}, game }); vi.stubGlobal('localStorage', { getItem: () => all, setItem: () => {} }); vi.resetModules(); const g = (await import('../src/store.ts')).save.game; vi.unstubAllGlobals(); return g; };
  const c = by('2008'), d = data('2008'), s = G.begin(c, d); for (let i = 0; i < 9; i++) G.step(c, d, s);
  expect((await load(s))?.i).toBe(9); expect(await load({ id: '2008', i: 5 })).toBeNull(); expect(await load({ ...s, id: '1800' })).toBeNull(); expect(await load({ ...s, units: [1] })).toBeNull(); expect(await load({ ...s, over: 'end' })).toBeNull();
});
