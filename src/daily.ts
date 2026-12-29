// The daily crash: one mystery crash a day, the same for everyone.
import { CRASHES, type Crash } from './crashes.ts';
/** Crashes that can be played blind: daily prices, American stocks. */
export const POOL = CRASHES.filter(c => !c.monthly && !c.tokyo);
/** Today's date where you are, as a day number. */
export const today = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
function deal(round: number) {
  let x = (round * 2654435761 + 1873) >>> 0; const out = [...POOL];
  for (let i = out.length - 1; i > 0; i--) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; const j = Math.floor(x / 2 ** 32 * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
/** Every crash comes up once before any repeats, and never two days in a row. */
export function crashOf(day: number): Crash {
  const n = POOL.length, round = Math.floor(day / n), at = day - round * n, now = deal(round);
  if (now[0] === deal(round - 1)[n - 1]) [now[0], now[1]] = [now[1], now[0]];
  return now[at];
}
