// The replay scores every move against leaving the money in cash.
import { readFileSync } from 'node:fs'; import { expect, test } from 'vitest'; import { CRASHES } from '../src/crashes.ts'; import * as G from '../src/engine.ts'; import { extremes, moves } from '../src/replay.ts';
const by = (id: string) => CRASHES.find(c => c.id === id)!, data = (id: string): G.Data => JSON.parse(readFileSync(`public/data/${id}.json`, 'utf8')), stocks = (c: G.Firm) => G.assets(c).filter(G.isStock);
const at = (c: G.Firm, d: G.Data, date: string) => d.t.findIndex((_, i) => G.dateOf(c, d, i) >= date);
const until = (c: G.Firm, d: G.Data, s: G.State, i: number) => { while (s.i < i && !s.over) G.step(c, d, s); };

test('selling before the worst of 2008 and buying back at the bottom is the best move', () => {
  const c = by('2008'), d = data('2008'), s = G.begin(c, d), sell = at(c, d, '2008-09-02'), back = at(c, d, '2009-03-09'); until(c, d, s, sell); const held = { ...s.own }; for (const a of stocks(c)) G.trade(c, d, s, a, 0); until(c, d, s, back); for (const a of stocks(c)) G.trade(c, d, s, a, held[a] * .5); until(c, d, s, 1e9);
  const all = moves(d, s, c.fee), { best } = extremes(all); expect(best!.i).toBe(sell); expect(best!.gain).toBeGreaterThan(.15); expect(best!.lots.filter(l => l.undone).every(l => l.to === back && l.change < -.2)).toBe(true); expect(best!.lots.every(l => !l.buy)).toBe(true);
});
test('selling at the bottom is the worst move', () => { const c = by('2020'), d = data('2020'), s = G.begin(c, d), low = at(c, d, '2020-03-23'); until(c, d, s, low); for (const a of stocks(c)) G.trade(c, d, s, a, 0); until(c, d, s, 1e9); const { best, worst } = extremes(moves(d, s, c.fee)); expect(best).toBeNull(); expect(worst!.i).toBe(low); expect(worst!.gain).toBeLessThan(-.1); });
test('the scores add up to the gap between you and doing nothing', () => {
  // No client money moves here, so every dollar of the gap comes from a trade.
  for (const id of ['1987', '2020', '1962', '1929']) for (const size of [0, 2]) { const c = G.sized(by(id), size), d = data(id), s = G.begin(c, d), base = G.passive(c, d); while (!s.over && s.i < 200) { G.step(c, d, s); s.trust = 60; s.office = 1e9; s.staff = 1; if (s.i % 23 === 0) { const st = stocks(c), a = st[s.i % st.length]; G.trade(c, d, s, a, s.own[a] * (s.i % 2 ? .4 : 1.5)); G.trade(c, d, s, 'bond', s.own.bond * (s.i % 3 ? 1.2 : .5)); } } expect(s.notes.filter(n => n.kind === 'out')).toEqual([]); const sum = moves(d, s, c.fee).reduce((x, m) => x + m.gain, 0); expect(Math.abs(sum - (s.unit - base[s.i])), `${id} ${size}`).toBeLessThan(.004); }
});
test('changing your mind on the same day counts as one move, and a margin call belongs to the broker', () => {
  const c = by('1929'), d = data('1929'), s = G.begin(c, d), a = stocks(c)[0], had = s.own[a]; G.trade(c, d, s, a, 0); G.trade(c, d, s, a, had); expect(s.moves!.length).toBe(1); expect(Math.abs(s.moves![0][2])).toBeLessThan(.001);
  const t = G.begin(c, d); G.borrow(c, t, 1e12); const st = stocks(c); for (const x of st) G.trade(c, d, t, x, t.own[x] + t.cash / st.length); while (!t.over && !t.notes.some(n => n.kind === 'margin')) G.step(c, d, t); const call = t.notes.find(n => n.kind === 'margin')!.i; expect(t.moves!.filter(m => m[0] === call).every(m => m[3] === 1 && m[2] < 0)).toBe(true);
});
test('games saved before the replay existed simply have none', () => { const c = by('1987'), d = data('1987'), s = G.begin(c, d); delete s.moves; G.trade(c, d, s, 'bond', 0); expect(s.trades.length).toBe(1); expect(moves(d, s, c.fee)).toEqual([]); });
