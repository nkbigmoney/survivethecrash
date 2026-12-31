// Runs the record player: which record is on, how the market changes it, and when it's allowed to play.
import { Band, beat, FOR, song, type Song } from './band.ts';
import { save } from './store.ts';
import { open } from './sound.ts';

let ctx: AudioContext | null = null, band: Band | null = null, dim: BiquadFilterNode, level: GainNode, timer = 0, at = 0, step = 0, on: Song | null = null, mood = 0, hushed = false, touched = false;
const heard = new Set<() => void>(), tell = () => heard.forEach(f => f());
/** Calls back when the music starts, stops or changes record. */
export const onMusic = (f: () => void) => { heard.add(f); };
/** The record that's on: the one someone picked, or the one that goes with the page. */
export function record(): Song {
  if (save.prefs.record !== 'auto') return song(save.prefs.record);
  const look = Object.keys(FOR).find(k => document.body.classList.contains(k)); return song(look ? FOR[look] : 'lofi');
}
export const playing = () => !!timer;
const loud = () => (save.prefs.volume / 100) ** 1.7 * 1.5;

function ready() {
  const c = open(); if (!c) return false; if (c === ctx) return true;
  ctx = c; const press = c.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 5; dim = c.createBiquadFilter(); dim.type = 'lowpass'; dim.frequency.value = hushed ? 750 : 16000; level = c.createGain(); level.gain.value = 0;
  band = new Band(c, dim); dim.connect(press).connect(level).connect(c.destination); return true;
}
/** Writes notes a third of a second ahead, so a busy moment on the page doesn't make the music stumble. */
function fill() {
  if (!ctx || !band || ctx.state !== 'running') return; const now = ctx.currentTime, next = record();
  if (next !== on) { on = next; step = 0; at = now + .12; band.out.gain.setTargetAtTime(next.gain, now, .03); tell(); }
  if (at < now) at = now + .05; while (at < now + .35) at += beat(band, on, step++, at, mood);
}
/** Starts, stops and sets the volume to match the settings. */
export function sync() {
  const want = touched && save.prefs.play && save.prefs.volume > 0 && !document.hidden;
  if (want && ready()) { level.gain.setTargetAtTime(loud(), ctx!.currentTime, .06); if (!timer) { timer = window.setInterval(fill, 90); at = 0; fill(); tell(); } }
  else if (timer) { clearInterval(timer); timer = 0; level.gain.setTargetAtTime(0, ctx!.currentTime, .05); tell(); }
}
/** What's going on: how bad the market is (0 to 2), and whether the clock is stopped, which sounds like the music is in the next room. */
export function scene(bad: number, quiet = false) { mood = bad; if (quiet === hushed) return; hushed = quiet; if (ctx) dim.frequency.setTargetAtTime(quiet ? 750 : 16000, ctx.currentTime, .15); }
/** A terrible day knocks the needle. */
export function jolt() { if (!ctx || !timer) return; const t = ctx.currentTime; dim.frequency.cancelScheduledValues(t); dim.frequency.setTargetAtTime(220, t, .03); dim.frequency.setTargetAtTime(hushed ? 750 : 16000, t + .5, .25); }
/** Browsers stay silent until the first press or key. After that, any press also brings the sound back if the phone cut it off. */
export function touch() { touched = true; if (save.prefs.play && !document.hidden) open(); sync(); }
for (const t of ['pointerup', 'click', 'keydown']) addEventListener(t, () => { if (!touched || ctx && ctx.state !== 'running') touch(); }, true);
document.addEventListener('visibilitychange', sync);
