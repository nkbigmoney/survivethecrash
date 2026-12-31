// The big chart: your firm against the market, both starting at 100.
export interface Look { c: HTMLCanvasElement; you: number[]; mkt: number[]; /** Doing nothing, drawn as dashes. */ base?: number[]; n: number; flags?: number[]; trades?: number[]; /** For the replay: what each day's trades made or cost, and names for the best and worst. */ scores?: Map<number, number>; tags?: [number, string][]; hover?: number | null; marks?: [number, string][]; upto?: number; view?: { lo: number; hi: number }; ease?: number }
import { dateOf, type Data } from './engine.ts'; import type { Crash } from './crashes.ts';
/** Where to write dates under the chart: every January, plus July when the crash is short. */
export function years(c: Crash, d: Data): [number, string][] { const out: [number, string][] = []; let was = dateOf(c, d, 0); for (let i = 1; i < d.t.length; i++) { const now = dateOf(c, d, i); if (now.slice(0, 4) !== was.slice(0, 4)) out.push([i, now.slice(0, 4)]); else if (d.t.at(-1)! < 800 && was.slice(5, 7) !== now.slice(5, 7) && ['04', '07', '10'].includes(now.slice(5, 7))) out.push([i, { '04': 'April', '07': 'July', '10': 'October' }[now.slice(5, 7)]!]); was = now; } return out; }
/** The canvas size and the era's colors, read once and kept until either changes. Reading them on every frame makes phones stutter. */
interface Kit { W: number; H: number; era: string; v: Record<string, string> }
const kits = new WeakMap<HTMLCanvasElement, Kit>(), NAMES = ['--body', '--dim', '--line', '--accent', '--panel', '--you', '--mkt', '--up', '--down'];
const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(all => { for (const { target: c, contentRect: r } of all as unknown as { target: HTMLCanvasElement; contentRect: DOMRect }[]) { const kit = kits.get(c); if (!c.isConnected) { watch!.unobserve(c); continue; } if (kit && (kit.W !== r.width || kit.H !== r.height)) { kit.W = r.width; kit.H = r.height; c.dispatchEvent(new Event('fit')); } } });
function kitOf(c: HTMLCanvasElement) {
  let kit = kits.get(c); const era = document.body.className + document.body.dataset.look;
  if (!kit || !kit.W) { const r = c.getBoundingClientRect(); if (!r.width || !r.height) return null; if (!kit) watch?.observe(c); kits.set(c, kit = { W: r.width, H: r.height, era: '', v: {} }); }
  if (kit.era !== era) { const css = getComputedStyle(c); kit.era = era; for (const n of NAMES) kit.v[n] = css.getPropertyValue(n).trim(); }
  return kit;
}
/** Draws the chart. Returns true while the scale is still moving, so the caller knows to draw again. */
export function draw(o: Look): boolean {
  const { c, you, mkt, n } = o, kit = kitOf(c); if (!kit) return false; const { W, H } = kit, v = (s: string) => kit.v[s], k = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
  const g = c.getContext('2d')!; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  // `end` can fall between two days, so the line grows smoothly.
  const end = Math.max(0, Math.min(you.length - 1, o.upto ?? you.length - 1)), last = Math.floor(end), val = (a: number[], i: number) => { const b = Math.floor(i); return b + 1 < a.length ? a[b] + (a[b + 1] - a[b]) * (i - b) : a[b]; };
  let lo = .92, hi = 1.08; for (const a of [you, mkt]) for (let i = 0; i < a.length; i++) { if (a[i] < lo) lo = a[i]; if (a[i] > hi) hi = a[i]; } if (o.base) for (let i = 0; i <= last; i++) { if (o.base[i] < lo) lo = o.base[i]; if (o.base[i] > hi) hi = o.base[i]; } const pad = (hi - lo) * .08; lo -= pad; hi += pad;
  let moving = false; if (o.view) { const w = o.view, e = w.hi ? o.ease ?? 1 : 1; w.lo += (lo - w.lo) * e; w.hi += (hi - w.hi) * e; moving = Math.abs(w.lo - lo) + Math.abs(w.hi - hi) > (hi - lo) * .002; if (moving) { lo = w.lo; hi = w.hi; } else { w.lo = lo; w.hi = hi; } }
  const L = 6, R = W - 48, T = 10, B = H - 28, x = (i: number) => L + (R - L) * i / Math.max(1, n - 1), y = (p: number) => B - (B - T) * (p - lo) / (hi - lo);
  g.font = `600 12px ${v('--body')}`; g.textBaseline = 'middle'; const st = [.02, .05, .1, .2, .25, .5, 1, 2].find(s => (hi - lo) / s <= 5) ?? 5;
  for (let p = Math.ceil(lo / st) * st; p < hi; p += st) { const one = Math.abs(p - 1) < 1e-6; g.strokeStyle = v(one ? '--dim' : '--line'); g.lineWidth = 1; g.beginPath(); g.moveTo(L, Math.round(y(p)) + .5); g.lineTo(R, Math.round(y(p)) + .5); g.stroke(); g.fillStyle = v('--dim'); g.fillText(one ? 'start' : (p < 1 ? '−' : '+') + Math.round(Math.abs(p - 1) * 100) + '%', R + 6, y(p)); }
  for (const [i, t] of o.marks ?? []) { const w = g.measureText(t).width; if (x(i) + w / 2 > R) continue; g.fillStyle = v('--line'); g.fillRect(x(i), B, 1, 6); g.fillStyle = v('--dim'); g.fillText(t, x(i) - w / 2, H - 9); }
  for (const f of o.flags ?? []) if (f <= end) { g.fillStyle = v('--accent'); g.fillRect(x(f) - 1, B - 2, 3, 8); }
  const line = (a: number[], col: string, w: number, fill = false) => { const s = Math.max(1, Math.floor(n / (W * 1.5))); g.beginPath(); g.moveTo(x(0), y(a[0])); for (let i = s; i <= last; i += s) g.lineTo(x(i), y(a[i])); g.lineTo(x(end), y(val(a, end))); g.strokeStyle = v(col); g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); if (fill) { g.lineTo(x(end), B); g.lineTo(x(0), B); g.globalAlpha = .1; g.fillStyle = v(col); g.fill(); g.globalAlpha = 1; } };
  line(mkt, '--mkt', 2); if (o.base) { g.setLineDash([5, 5]); line(o.base, '--dim', 1.5); g.setLineDash([]); } line(you, '--you', 3, true);
  for (const t of o.trades ?? []) if (t <= end) { g.beginPath(); g.arc(x(t), y(you[t]), 3.5, 0, 7); g.fillStyle = v('--panel'); g.fill(); g.strokeStyle = v('--you'); const won = o.scores?.get(t); if (won !== undefined) { g.strokeStyle = g.fillStyle = v(won < 0 ? '--down' : '--up'); g.fill(); } g.lineWidth = 2; g.stroke(); }
  // Labels on the best and worst moves, kept inside the chart and off each other.
  const put: [number, number, number][] = []; for (const [t, name] of o.tags ?? []) if (t <= end) { const good = (o.scores?.get(t) ?? 0) >= 0, col = v(good ? '--up' : '--down'); g.font = `700 13px ${v('--body')}`; const w = g.measureText(name).width + 14, px = x(t), py = y(you[t]), lx = Math.max(L, Math.min(R - w, px - w / 2)); let ly = py - 40 < T ? py + 20 : py - 40; if (put.some(p => Math.abs(p[1] - ly) < 24 && lx < p[0] + p[2] && p[0] < lx + w)) ly = ly < py ? py + 20 : py - 40; ly = Math.max(T, Math.min(B - 22, ly)); put.push([lx, ly, w]); g.strokeStyle = g.fillStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px, ly < py ? ly + 22 : ly); g.stroke(); g.beginPath(); g.arc(px, py, 6, 0, 7); g.fill(); g.fillRect(lx, ly, w, 22); g.fillStyle = v('--panel'); g.fillText(name, lx + 7, ly + 11.5); }
  const h = o.hover ?? end; if (o.hover != null) { g.strokeStyle = v('--dim'); g.lineWidth = 1; g.beginPath(); g.moveTo(x(h), T); g.lineTo(x(h), B); g.stroke(); }
  for (const [a, col] of [[mkt, '--mkt'], [you, '--you']] as const) { g.beginPath(); g.arc(x(h), y(val(a, h)), 5, 0, 7); g.fillStyle = v(col); g.fill(); }
  return moving;
}
export const at = (c: HTMLCanvasElement, clientX: number, n: number, len: number) => { const r = c.getBoundingClientRect(); return Math.max(0, Math.min(len - 1, Math.round((clientX - r.left - 6) / (r.width - 54) * (n - 1)))); };
