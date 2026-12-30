// Scores your moves after a run ends: what each one made or cost, for the replay on the ending screen.
import type { Data, State } from './engine.ts';

export interface Lot { a: string; buy: boolean; gain: number; from: number; to: number; undone: boolean; change: number }
/** Everything you did on one day. `gain` is a share of the money you started with. */
export interface Move { i: number; gain: number; lots: Lot[]; forced: boolean }

/**
 * Each buy or sale is measured against leaving that money in cash, from the day you made it until you undid it or the run ended.
 * So selling before a drop and buying back later counts as one good sale. Fees are taken off both ways.
 */
export function moves(d: Data, s: State, fee: number): Move[] {
  if (!s.moves?.length) return [];
  const end = s.i, index = new Map<string, number[]>(), cash = [1]; for (let i = 1; i <= end; i++) cash.push(cash[i - 1] * (1 + d.r.rf[i] / 1e5));
  const price = (a: string) => { let p = index.get(a); if (!p) { p = [1]; for (let i = 1; i <= end; i++) p.push(p[i - 1] * (1 + d.r[a][i] / 1e5)); index.set(a, p); } return p; };
  const days = new Map<number, Move>(), open = new Map<string, { i: number; q: number; forced: boolean }[]>();
  // q is how many shares of `a` were bought (+) or sold (−), for each dollar the firm started with.
  const score = (a: string, i: number, to: number, q: number, undone: boolean, forced: boolean) => {
    const p = price(a), was = p[i], now = p[to], gain = q * (now / cash[to] - was / cash[i]) * cash[to] - Math.abs(q) * fee * (was + (undone ? now : 0));
    let m = days.get(i); if (!m) days.set(i, m = { i, gain: 0, lots: [], forced: true }); m.gain += gain; m.forced &&= forced; m.lots.push({ a, buy: q > 0, gain, from: i, to, undone, change: now / was - 1 });
  };
  for (const [i, a, x, broker] of s.moves) {
    let q = x / price(a)[i]; const list = open.get(a) ?? []; open.set(a, list);
    while (list.length && Math.sign(list[0].q) === -Math.sign(q) && Math.abs(q) > 1e-9) { const o = list[0], part = Math.sign(o.q) * Math.min(Math.abs(o.q), Math.abs(q)); score(a, o.i, i, part, true, o.forced); o.q -= part; q += part; if (Math.abs(o.q) < 1e-9) list.shift(); }
    if (Math.abs(q) > 1e-9) list.push({ i, q, forced: !!broker });
  }
  for (const [a, list] of open) for (const o of list) score(a, o.i, end, o.q, false, o.forced);
  return [...days.values()].sort((a, b) => a.i - b.i);
}
/** The best and worst, if they really made or lost something. */
export const extremes = (all: Move[]) => { const by = [...all].sort((a, b) => b.gain - a.gain), best = by[0], worst = by.at(-1); return { best: best && best.gain > .0005 ? best : null, worst: worst && worst.gain < -.0005 ? worst : null }; };
