// A challenge: one finished run, packed into a link. Nothing is stored anywhere. The link is the whole message.
// No screens in here, so tests can use it. Links come from strangers, so unpack() trusts nothing.
import { CRASHES, type Crash } from './crashes.ts';
import { POOL } from './daily.ts';
import { stars, type Data, type State } from './engine.ts';
import { cleanName, RULES } from './prefs.ts';

const OVER = ['end', 'clients', 'broke', 'office'] as const, MOST = 64, STEP = 2000;
export interface Rival {
  id: string; size: number; rules: string[]; blind: boolean;
  /** The day number, if it was that day's daily crash. */
  daily?: number;
  name: string; stars: number; over: typeof OVER[number]; unit: number; worst: number;
  /** The last day of the run, and the line as a few [day, value] points. */
  day: number; line: [number, number][];
}
/** The days that matter most to the shape of a line, so a sudden crash keeps its cliff. */
export function sketch(a: number[], most = MOST): [number, number][] {
  const keep = [0, a.length - 1], gap = (p: number, q: number) => { let at = -1, far = .0015; for (let i = p + 1; i < q; i++) { const off = Math.abs(a[i] - (a[p] + (a[q] - a[p]) * (i - p) / (q - p))); if (off > far) { far = off; at = i; } } return { at, far }; };
  let parts = [{ p: 0, q: a.length - 1, ...gap(0, a.length - 1) }];
  while (keep.length < most) {
    const worst = parts.reduce((x, y) => y.at >= 0 && (x.at < 0 || y.far > x.far) ? y : x); if (worst.at < 0) break;
    keep.push(worst.at); parts = parts.filter(x => x !== worst).concat({ p: worst.p, q: worst.at, ...gap(worst.p, worst.at) }, { p: worst.at, q: worst.q, ...gap(worst.at, worst.q) });
  }
  return [...new Set(keep)].sort((x, y) => x - y).map(i => [i, a[i]]);
}
/** The line again, one value a day. */
export function trace(r: Rival, days: number): number[] {
  const out: number[] = [], l = r.line; let k = 0;
  for (let i = 0; i <= Math.min(r.day, days - 1); i++) { while (k < l.length - 2 && l[k + 1][0] < i) k++; const [p, a] = l[k], [q, b] = l[k + 1]; out.push(a + (b - a) * (i - p) / (q - p)); }
  return out;
}
/** A run that just ended, as a challenge. */
export function fromRun(c: Crash, d: Data, s: State, firm: string): Rival {
  return { id: c.id, size: s.size ?? 1, rules: RULES.map(r => r[0]).filter(r => s.rules?.includes(r)), blind: s.blind, ...(s.daily !== undefined && { daily: s.daily }), name: cleanName(firm), stars: stars(c, d, s).filter(Boolean).length, over: s.over || 'end', unit: s.unit, worst: s.worst, day: s.i, line: sketch(s.units) };
}
const sum = (b: number[]) => { let x = 0x811c9dc5; for (const v of b) x = Math.imul(x ^ v, 0x01000193); return (x ^ x >>> 16) & 0xffff; };
const whole = (v: number, top: number) => Math.min(top, Math.max(0, Math.round(v)));
export function pack(r: Rival): string {
  const b: number[] = [], u16 = (v: number) => b.push(v >> 8, v & 255), any = (v: number) => { while (v > 127) { b.push(v & 127 | 128); v >>= 7; } b.push(v); }, unit = whole(r.unit * 1e6, 0xffffffff), name = [...new TextEncoder().encode(r.name)];
  b.push(1); u16(+r.id); b.push(r.size | RULES.reduce((n, x, i) => n | (r.rules.includes(x[0]) ? 4 << i : 0), 0) | (r.blind ? 32 : 0) | (r.daily !== undefined ? 64 : 0), r.stars | OVER.indexOf(r.over) << 2);
  u16(Math.floor(unit / 65536)); u16(unit % 65536); u16(whole(r.worst * 1e4, 1e4)); if (r.daily !== undefined) u16(r.daily); b.push(name.length, ...name, r.line.length);
  let was = 0; for (const [i, v] of r.line) { any(i - was); u16(whole(v * STEP, 65535)); was = i; }
  u16(sum(b)); return btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
/** Reads a link. Null if any of it is missing, changed or impossible. */
export function unpack(text: unknown): Rival | null {
  if (typeof text !== 'string' || !/^[\w-]{20,900}$/.test(text)) return null;
  try {
    const b = [...atob(text.replaceAll('-', '+').replaceAll('_', '/'))].map(x => x.charCodeAt(0)); let at = 0;
    const u8 = () => { if (at >= b.length) throw 0; return b[at++]; }, u16 = () => u8() * 256 + u8(), any = () => { let v = 0, k = 0, x; do { x = u8(); v |= (x & 127) << k; k += 7; } while (x > 127 && k < 21); return v; };
    const check = b.splice(-2); if (sum(b) !== check[0] * 256 + check[1] || u8() !== 1) return null;
    const id = String(u16()), f = u8(), g = u8(), unit = (u16() * 65536 + u16()) / 1e6, worst = u16() / 1e4, daily = f & 64 ? u16() : undefined, size = f & 3, blind = !!(f & 32), over = OVER[g >> 2], c = CRASHES.find(x => x.id === id);
    const len = u8(); if (at + len > b.length) return null; const name = cleanName(new TextDecoder().decode(new Uint8Array(b.slice(at, at += len))).replaceAll('\ufffd', '')), n = u8(), line: [number, number][] = [];
    for (let k = 0, day = 0; k < n; k++) { const step = any(); day += step; if (k ? !step : step) return null; line.push([day, u16() / STEP]); }
    if (!c || size > 2 || !over || g & 3 && over !== 'end' || at !== b.length || n < 2 || n > MOST || worst > 1 || (blind || daily !== undefined) && !POOL.includes(c) || daily !== undefined && (!blind || size !== 1)) return null;
    return { id, size, rules: RULES.map(r => r[0]).filter((_, i) => f & 4 << i), blind, ...(daily !== undefined && { daily }), name, stars: g & 3, over, unit, worst, day: line[n - 1][0], line };
  } catch { return null; }
}
/** Are these two runs of the same challenge? */
export const matched = (a: Rival, b: Rival) => a.id === b.id && a.size === b.size && a.blind === b.blind && a.rules.join() === b.rules.join();
type Run = Pick<Rival, 'over' | 'unit' | 'day'>;
/** Who did better: 1 for the first, -1 for the second, 0 for a tie. Staying open beats closing, then more money wins. If both closed, lasting longer wins. */
export function duel(a: Run, b: Run): 1 | 0 | -1 {
  const up = a.over === 'end', other = b.over === 'end', by = up !== other ? +up - +other : up ? Math.round(a.unit * 1000) - Math.round(b.unit * 1000) : a.day - b.day;
  return by > 0 ? 1 : by < 0 ? -1 : 0;
}
