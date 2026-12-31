// Sound, made on the spot so there's nothing to download. It's off until someone turns it on.
import { save } from './store.ts';
let ctx: AudioContext | null = null, last = 0;
/** The one audio output, shared with the music. Browsers only allow sound after a press, so this is called from one. */
export function open() { try { ctx ??= new AudioContext(); if (ctx.state !== 'running') void ctx.resume().catch(() => {}); } catch { ctx = null; } return ctx; }
export const wake = () => { if (save.prefs.sound) open(); };
function note(hz: number, to: number, long: number, loud: number, type: OscillatorType = 'sine', wait = 0) {
  const level = save.prefs.sound; if (!level || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(loud * (level === 1 ? .35 : 1), t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + long + .02);
}
/** One day on the tape: a click, or a thud or a lift when the market really moves. */
export function dayGone(move: number, big: number) { const now = performance.now(); if (move < -big) return note(130, 55, .5, .5); if (move > big) return note(330, 500, .25, .18); if (now - last < 70) return; last = now; note(1700, 1300, .02, .05, 'square'); }
/** The opening and closing bell. */
export const bell = () => { for (const [hz, l] of [[1180, .22], [1770, .1], [2950, .05]]) note(hz, hz * .995, 1.3, l); };
export const news = () => { note(660, 655, .16, .16); note(880, 872, .3, .16, 'sine', .12); };
export const traded = () => { note(420, 640, .07, .14, 'triangle'); };
export const alarm = () => { for (const w of [0, .22, .44]) note(240, 200, .16, .22, 'sawtooth', w); };
