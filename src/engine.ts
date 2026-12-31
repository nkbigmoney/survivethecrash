// The rules. No screens in here, so tests and scripts can play whole games.
import type { Crash } from './crashes.ts'; import type { Do } from './asks.ts';
export interface Data { d0: string; t: number[]; ev: number[]; r: Record<string, number[]> }
export interface State { id: string; size?: number; i: number; own: Record<string, number>; cash: number; loan: number; unit: number; peak: number; worst: number; mkt: number; mktPeak: number; mktWorst: number; trust: number; mood: number; idle: number; staff: number; office: number; called: number; promise: number | null; promised: number; paid: number; start: number; seen: number; units: number[]; mkts: number[]; trades: number[]; /** Day, what, how much (as a share of the firm, scaled by how it has done), and 1 if the broker did it. Games saved before the replay existed don't have it. */ moves?: [number, string, number, 1?][]; over: '' | 'end' | 'clients' | 'broke' | 'office'; blind: boolean; daily?: number; /** House rules this run was started with (see prefs.ts). */ rules?: string[]; /** The challenge this run answers, as it came in the link (see challenge.ts). */ vs?: string; notes: Note[] }
export interface Note { i: number; kind: 'margin' | 'out' | 'in' | 'staff' | 'promise'; n: number }
/** How hard the game is: the size of the firm you run. The prices and the three stars are the same for everyone. */
export interface Size { name: string; level: string; k: number; staff: number; pay: number; saved: number; trust: number; start: number; touchy: number; push: number }
// k: client money next to a medium firm. staff: people (or teams) to start with. pay: what one costs a month, as a share of client money. saved: months of pay in the bank.
// trust: where clients start. start: where they settle when nothing is wrong. touchy: how hard they take losses. push: how far your own orders move the price.
export const SIZES: Size[] = [
  { name: 'Small', level: 'Easy', k: .25, staff: 2, pay: .00026, saved: 30, trust: 78, start: 78, touchy: .7, push: 0 },
  { name: 'Medium', level: 'Normal', k: 1, staff: 3, pay: .0002, saved: 20, trust: 70, start: 72, touchy: 1, push: 0 },
  { name: 'Giant', level: 'Hard', k: 20, staff: 3, pay: .0002, saved: 8, trust: 64, start: 60, touchy: 2, push: .006 },
];
/** A crash as a firm of one size meets it. */
export type Firm = Crash & { size?: number };
export const sized = (c: Crash, size: number): Firm => ({ ...c, aum: c.aum * SIZES[size].k, fee: c.fee + SIZES[size].push, size });
const of = (x: { size?: number }) => SIZES[x.size ?? 1] ?? SIZES[1];
export const assets = (c: Crash) => c.monthly ? ['mkt', 'bond', 'gold'] : [...(c.tokyo ? ['tokyo'] : []), ...c.sectors, 'bond', 'gold'];
export const isStock = (a: string) => a !== 'bond' && a !== 'gold';
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const goldOpen = (c: Crash, d: Data, i: number) => c.gold !== null && dateOf(c, d, i) >= c.gold;
/** Day 0 of the data is the first trading day on or after `from`. */
export const dateOf = (c: Crash, d: Data, i: number) => new Date(Date.parse(d.d0.length === 7 ? d.d0 + '-01' : d.d0) + d.t[i] * 864e5).toISOString().slice(0, c.monthly ? 7 : 10);
export const equity = (s: State) => Object.values(s.own).reduce((a, b) => a + b, 0) + s.cash - s.loan;
export const invested = (s: State) => Object.values(s.own).reduce((a, b) => a + b, 0);
/** What one employee, or the rent, costs for a month. */
export const pay = (c: Firm) => c.aum * of(c).pay; export const costs = (c: Firm, s: State) => pay(c) * (s.staff + 1); export const income = (s: State) => equity(s) * .01 / 12;
const under = (s: State, rule: string) => Array.isArray(s.rules) && s.rules.includes(rule);
/** Days until you can trade again, under the once-a-month house rule. Any number of trades on one day is fine. */
export const resting = (d: Data, s: State) => { const last = s.trades.at(-1); return under(s, 'month') && last !== undefined && last < s.i ? Math.max(0, 28 - (d.t[s.i] - d.t[last])) : 0; };
export const maxLoan = (c: Crash, s: State) => under(s, 'loan') ? 0 : Math.max(0, equity(s) * (c.borrow - 1));
export function begin(c: Firm, d: Data, blind = false): State {
  const own: Record<string, number> = {}; for (const a of assets(c)) own[a] = 0;
  const st = assets(c).filter(isStock), tok = c.tokyo ? .35 : 0; for (const a of st) own[a] = a === 'tokyo' ? c.aum * tok : c.aum * (.7 - tok) / (st.length - (tok ? 1 : 0)); own.bond = c.aum * .2;
  const z = of(c); return { id: c.id, size: c.size ?? 1, i: 0, own, cash: c.aum * .1, loan: 0, unit: 1, peak: 1, worst: 0, mkt: 1, mktPeak: 1, mktWorst: 0, trust: z.trust, mood: 0, idle: 0, staff: z.staff, office: pay(c) * z.saved, called: -99, promise: null, promised: 0, paid: 0, start: c.aum, seen: -1, units: [1], mkts: [1], trades: [], moves: [], over: '', blind, notes: [] };
}
/** Remembers a move for the replay. Several on one day count as one. */
function jot(s: State, a: string, x: number, broker?: 1) { if (!s.moves) return; for (let k = s.moves.length - 1; k >= 0 && s.moves[k][0] === s.i; k--) if (s.moves[k][1] === a && s.moves[k][3] === broker) { s.moves[k][2] += x; return; } s.moves.push(broker ? [s.i, a, x, 1] : [s.i, a, x]); }
/** Buys or sells until you hold `dollars` of one thing. Buying is limited to your cash. */
export function trade(c: Crash, d: Data, s: State, a: string, dollars: number) {
  if (s.over || resting(d, s) || (a === 'gold' && !goldOpen(c, d, s.i))) return 0; const have = s.own[a], want = Math.max(0, dollars), before = equity(s), was = s.unit; let move = want - have; if (move > 0) move = Math.min(move, Math.max(0, s.cash) / (1 + c.fee)); if (Math.abs(move) < c.aum * .0005) return 0;
  s.own[a] = have + move; s.cash -= move + Math.abs(move) * c.fee; if (s.own[a] < 1) { s.cash += s.own[a]; s.own[a] = 0; } if (s.cash < 0 && s.cash > -1) s.cash = 0; s.unit *= equity(s) / before; if (s.trades.at(-1) !== s.i) s.trades.push(s.i); jot(s, a, move / before * was); return move;
}
export function borrow(c: Crash, s: State, dollars: number) { const want = clamp(dollars, 0, Math.max(s.loan, maxLoan(c, s))), up = want - s.loan; if (up < 0) { const back = Math.min(-up, Math.max(0, s.cash)); s.loan -= back; s.cash -= back; } else { s.loan += up; s.cash += up; } }
/** Moves client money in (+) or out (−). It doesn't count as a gain or a loss. */
function flow(c: Crash, s: State, dollars: number) { if (dollars >= 0) { s.cash += dollars; return; } let need = -dollars; const fromCash = Math.min(s.cash, need); s.cash -= fromCash; need -= fromCash; if (need > 0) { const all = invested(s), before = equity(s), k = Math.min(1, need * (1 + c.fee) / Math.max(1, all)); for (const a in s.own) s.own[a] *= 1 - k; const cost = need * c.fee; s.unit *= (before - need - cost) / Math.max(1, before - need); } }
export function choose(c: Firm, s: State, o: Do) { s.mood = clamp(s.mood + (o.mood ?? 0), -40, 30); s.trust = clamp(s.trust + (o.mood ?? 0) * .5, 0, 100); s.office += (o.office ?? 0) * costs(c, s); if (o.aum) flow(c, s, equity(s) * o.aum); if (o.promise) { s.promise = s.unit; s.promised = s.i; } }
export const canCall = (d: Data, s: State) => !under(s, 'calls') && d.t[s.i] - s.called >= 45; export function call(c: Firm, d: Data, s: State) { if (!canCall(d, s)) return; s.called = d.t[s.i]; s.mood = clamp(s.mood + 7, -40, 30); s.office -= costs(c, s) * .35; }
export const maxStaff = (s: State) => of(s).staff * 2; export const hire = (s: State, by: number) => { s.staff = clamp(s.staff + by, 1, maxStaff(s)); };
/** Where client trust is heading, and the reasons, in points. */
export function feelings(d: Data, s: State) {
  const z = of(s), dd = s.unit / s.peak - 1, span = 63, k = Math.max(0, s.units.length - 1 - (d.t.length < 100 ? 4 : span)), lag = clamp(s.unit / s.units[k] - s.mkt / s.mkts[k], -.25, .25), idle = s.idle > 90 ? -Math.min(55, (s.idle - 90) / 4) * (s.mkt < s.mktPeak * .85 ? .35 : 1) : 0;
  return { start: z.start, loss: 140 * z.touchy * Math.min(0, dd + .04), lag: 130 * (lag < 0 ? z.touchy : 1) * lag, idle, staff: (s.staff - z.staff) * 4, mood: s.mood };
}
export const target = (d: Data, s: State) => clamp(Object.values(feelings(d, s)).reduce((a, b) => a + b, 0), 0, 100);
/** One trading day, or one month in the oldest crashes. */
export function step(c: Firm, d: Data, s: State) {
  if (s.over) return; const i = ++s.i, gap = d.t[i] - d.t[i - 1], before = equity(s); for (const a in s.own) s.own[a] *= 1 + d.r[a][i] / 1e5; const rf = d.r.rf[i] / 1e5; s.cash *= 1 + rf; s.loan *= 1 + rf + (c.id === '1929' ? .04 : .02) * gap / 365;
  let now = equity(s); if (now <= 0) { s.own = Object.fromEntries(Object.keys(s.own).map(a => [a, 0])); s.cash = s.loan = 0; now = 0; } s.unit *= now / before; s.mkt *= 1 + d.r.mkt[i] / 1e5; s.peak = Math.max(s.peak, s.unit); s.mktPeak = Math.max(s.mktPeak, s.mkt); s.worst = Math.max(s.worst, 1 - s.unit / s.peak); s.mktWorst = Math.max(s.mktWorst, 1 - s.mkt / s.mktPeak); s.units.push(s.unit); s.mkts.push(s.mkt);
  if (now <= 0) { s.over = 'broke'; return; }
  // The broker sells for you when your own money is too small a part of what you hold.
  if (s.loan > 0 && invested(s) + s.cash > now * c.borrow * 1.3) { const goal = now * c.borrow, sell = Math.min(invested(s), invested(s) + s.cash - goal), k = sell / invested(s); for (const a in s.own) { if (s.own[a] > 0) jot(s, a, -s.own[a] * k / now * s.unit, 1); s.own[a] *= 1 - k; } const cost = sell * c.fee, pay = sell - cost + s.cash, owed = s.loan; s.loan -= Math.min(s.loan, pay); s.cash = Math.max(0, pay - owed); if (s.loan < 1) s.loan = 0; s.unit *= equity(s) / now; s.mood -= 14; s.notes.push({ i, kind: 'margin', n: sell }); now = equity(s); }
  const safe = s.cash / now; s.idle = safe > .8 ? s.idle + gap : Math.max(0, s.idle - gap * 2); s.mood *= Math.exp(-gap / 75);
  if (s.promise !== null) { if (s.unit < s.promise * .94) { s.mood = clamp(s.mood - 20, -40, 30); s.promise = null; s.notes.push({ i, kind: 'promise', n: 0 }); } else if (d.t[i] - d.t[s.promised] > 90) s.promise = null; }
  s.trust += (target(d, s) - s.trust) * (1 - Math.exp(-gap / 40));
  if (d.t[i] - s.paid >= 30) { const months = Math.max(1, Math.round((d.t[i] - s.paid) / 30.4)); s.paid = d.t[i]; s.office += (income(s) - costs(c, s)) * months;
    if (s.trust < 45) { const out = equity(s) * (45 - s.trust) / 45 * .22; flow(c, s, -out); s.notes.push({ i, kind: 'out', n: out }); } else if (s.trust > 72) { const more = equity(s) * (s.trust - 72) / 28 * .05; flow(c, s, more); s.notes.push({ i, kind: 'in', n: more }); }
    if (s.office < 0 && s.staff > 1) { s.staff--; s.mood -= 4; s.notes.push({ i, kind: 'staff', n: 1 }); } }
  if (s.trust < 6) s.over = 'clients'; else if (equity(s) < c.aum * .12) s.over = 'broke'; else if (s.office < -4 * pay(c) * 2) s.over = 'office'; else if (i >= d.t.length - 1) s.over = 'end';
}
/** How far ahead of doing nothing you must finish for the second star, so luck alone doesn't earn it. */
export const LEAD = .015;
/** Stars: still open, better than never touching the starting mix (you have to have traded: clients taking cash out can lift the result by itself), and never down more than half as much as the market. */
export const stars = (c: Crash, d: Data, s: State) => s.over !== 'end' ? [false, false, false] : [true, s.trades.length > 0 && s.unit - 1 > whatIf(c, d, 'nothing') + LEAD, s.worst < s.mktWorst / 2];
/** Doing nothing, day by day: what the starting mix alone would be worth, starting at 1. */
export function passive(c: Crash, d: Data) { const s = begin(c, d), v = s.own, out = [1]; let cash = s.cash; for (let i = 1; i < d.t.length; i++) { let sum = 0; for (const a in v) sum += v[a] *= 1 + d.r[a][i] / 1e5; cash *= 1 + d.r.rf[i] / 1e5; out.push((sum + cash) / c.aum); } return out; }
/** What one plan would have done, for the ending: hold the starting mix, hold cash, or hold stocks. */
export function whatIf(c: Crash, d: Data, plan: 'nothing' | 'cash' | 'stocks') { const s = begin(c, d), v = plan === 'nothing' ? s.own : {} as Record<string, number>; let cash = plan === 'nothing' ? s.cash : plan === 'cash' ? c.aum : 0, m = plan === 'stocks' ? c.aum : 0; for (let i = 1; i < d.t.length; i++) { for (const a in v) v[a] *= 1 + d.r[a][i] / 1e5; cash *= 1 + d.r.rf[i] / 1e5; m *= 1 + d.r.mkt[i] / 1e5; } return (Object.values(v).reduce((a, b) => a + b, 0) + cash + m) / c.aum - 1; }
