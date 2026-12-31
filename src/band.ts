// The band: eight records, played by the browser with no audio files. Seven are original. The classical one is Grieg's, written in 1875 and free for anyone to use.
export interface Song { id: string; name: string; title: string; by: string; color: string; bpm: [number, number, number]; /** How late the off notes land, as a part of a 16th. */ swing?: number; swing8?: number; gain: number; play: (n: Now) => void }
/** One 16th note: which bar, which 16th in it, when, how long, and how bad the market is (0 fine, 1 falling, 2 crashing). */
export interface Now { b: Band; bar: number; s: number; t: number; q: number; mood: number }
type Chord = [root: number, ...notes: number[]];
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12), M = [0, 4, 7], m = [0, 3, 7], M7 = [0, 4, 7, 11], m7 = [0, 3, 7, 10], d7 = [0, 4, 7, 10], h7 = [0, 3, 6, 10];
const ch = (root: number, kind: number[]): Chord => [root, ...kind.map(k => root + k)];
/** The k-th note going up through a chord, over as many octaves as it takes. */
const up = (c: Chord, k: number, oct = 0) => { const n = c.length - 1; return c[1 + ((k % n) + n) % n] + 12 * (Math.floor(k / n) + oct); };

/** Updates a control in small blocks, which costs phones far less. */
const slow = (p: AudioParam) => { try { p.automationRate = 'k-rate'; } catch { /* older browsers do it the costly way */ } };

export class Band {
  readonly out: GainNode; private hiss: AudioBuffer;
  constructor(readonly ctx: BaseAudioContext, to: AudioNode) {
    this.out = ctx.createGain(); this.out.connect(to);
    this.hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = this.hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  private env(t: number, long: number, loud: number, attack: number, hold: boolean) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(loud, t + attack); if (hold) g.gain.setValueAtTime(loud, Math.max(t + attack, t + long * .7)); g.gain.exponentialRampToValueAtTime(.0001, t + long); g.connect(this.out); return g; }
  tone(type: OscillatorType, n: number, t: number, long: number, loud: number, o: { cut?: number; to?: number; attack?: number; hold?: boolean; tune?: number; slide?: number } = {}) {
    const osc = this.ctx.createOscillator(), g = this.env(t, long, loud, o.attack ?? .005, !!o.hold); osc.type = type; osc.frequency.setValueAtTime(hz(n), t); if (o.slide !== undefined) osc.frequency.exponentialRampToValueAtTime(hz(o.slide), t + Math.min(long, .14)); if (o.tune) osc.detune.value = o.tune;
    if (o.cut) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; slow(f.frequency); f.frequency.setValueAtTime(o.cut, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + long); osc.connect(f).connect(g); } else osc.connect(g); osc.start(t); osc.stop(t + long + .02);
  }
  private noise(t: number, long: number, loud: number, type: BiquadFilterType, cut: number) { const n = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(); n.buffer = this.hiss; f.type = type; slow(f.frequency); f.frequency.value = cut; n.connect(f).connect(this.env(t, long, loud, .002, false)); n.start(t, Math.random() * .5); n.stop(t + long + .02); }
  // The players
  piano(n: number, t: number, long: number, loud: number) { this.tone('triangle', n, t, long, loud); this.tone('sine', n + 12, t, long * .6, loud * .3); }
  keys(n: number, t: number, long: number, loud: number) { this.tone('sine', n, t, long, loud, { attack: .012 }); this.tone('triangle', n + 12, t, long * .3, loud * .16); }
  bass(n: number, t: number, long: number, loud: number) { this.tone('triangle', n, t, long, loud, { cut: 700 }); this.tone('sine', n, t, long, loud * .5); }
  horn(n: number, t: number, long: number, loud: number) { this.tone('sawtooth', n, t, long, loud, { cut: 1700, to: 700, attack: .03, hold: true }); }
  pluck(n: number, t: number, long: number, loud: number) { this.tone('triangle', n, t, long, loud, { cut: 2600, to: 500 }); this.tone('sawtooth', n, t, long * .5, loud * .22, { cut: 1500 }); }
  pad(notes: number[], t: number, long: number, loud: number, cut = 1100) { for (const n of notes) for (const tune of [-7, 7]) this.tone('sawtooth', n, t, long, loud, { cut, attack: Math.min(.12, long * .2), hold: true, tune }); }
  kick(t: number, loud = 1) { this.tone('sine', 53, t, .22, loud, { slide: 28 }); }
  snare(t: number, loud = 1) { this.noise(t, .14, loud * .5, 'highpass', 1500); this.tone('triangle', 55, t, .09, loud * .4); }
  hat(t: number, loud = 1, long = .035) { this.noise(t, long, loud * .3, 'highpass', 7000); }
  crash(t: number, loud = 1) { this.noise(t, 1.2, loud * .3, 'highpass', 4500); }
  /** A cash register. */
  ching(t: number, loud = 1) { this.noise(t, .05, loud * .3, 'bandpass', 3000); for (const [k, n] of [[.07, 95], [.13, 100]]) this.tone('square', n, t + k, .28, loud * .12, { cut: 6000 }); }
  pop(t: number) { this.noise(t, .006, .05 + Math.random() * .09, 'bandpass', 2200); }
}

const C = 48, D = 50, E = 52, F = 53, G = 55, A = 57, B = 59;
/** Picks the chord for a bar: one list while things are fine, another once they aren't. */
const pick = (n: Now, fine: Chord[], bad: Chord[], bars = 1) => { const l = n.mood ? bad : fine, k = Math.floor(n.bar / bars); return { c: l[k % l.length], next: l[(k + 1) % l.length], k: k % l.length }; };
type Riff = [step: number, note: number][];
const RAG: Riff[] = [[[0, 3], [2, 4], [3, 5], [6, 4], [8, 3], [10, 4], [11, 2], [14, 3]], [[1, 5], [3, 4], [4, 3], [6, 4], [9, 5], [11, 3], [12, 2]], [[0, 4], [1, 5], [3, 6], [6, 5], [7, 4], [10, 3], [12, 4], [14, 5]], [[0, 6], [3, 5], [6, 4], [8, 3], [11, 4], [12, 3]]];
const SWING: Riff[] = [[[0, 4], [4, 5], [6, 6], [10, 5], [12, 4]], [[2, 3], [6, 4], [8, 2]], [], [[6, 6], [8, 5], [10, 4], [12, 5], [14, 3]], [[0, 5], [6, 4], [12, 6]], [[4, 4], [6, 3], [8, 4], [14, 2]], [], []];
// Two bars of eighth notes at a time. 99 is a rest.
const KING = [[0, 2, 3, 5, 7, 3, 7, 99, 6, 2, 6, 99, 5, 1, 5, 99], [0, 2, 3, 5, 7, 3, 7, 12, 10, 7, 3, 7, 10, 99, 99, 99]], KING2 = [[0, 2, 4, 5, 7, 4, 7, 99, 8, 4, 8, 99, 7, 4, 7, 99], [0, 2, 4, 5, 7, 4, 7, 99, 8, 4, 8, 99, 7, 99, 99, 99]];

export const SONGS: Song[] = [
  { id: 'jazz', name: 'Jazz', title: 'Black Tuesday Blues', by: 'For 1929', color: '#c98a1b', bpm: [126, 136, 152], swing8: .33, gain: 1, play(n) {
    const { b, s, t, q, bar } = n, { c, next } = pick(n, [ch(D, m7), ch(G - 12, d7), ch(C, M7), ch(A - 12, d7), ch(D, m7), ch(G - 12, d7), ch(C, M7), ch(C, d7)], [ch(C, m7), ch(56 - 12, d7), ch(D, h7), ch(G - 12, d7)]);
    if (s % 4 === 0) b.bass([c[0], up(c, 1), up(c, 2), next[0] + (next[0] > c[0] ? -1 : 1)][s / 4] - 12, t, q * 3.6, .32);
    if ([0, 4, 6, 8, 12, 14].includes(s)) b.hat(t, s % 8 === 4 ? .7 : .45, .09); if (s === 4 || s === 12) b.snare(t, .16); if (n.mood === 2 && s % 8 === 0) b.kick(t, .4);
    if (s === (bar % 2 ? 6 : 10) || s === 14 && bar % 4 === 3) for (const x of c.slice(2)) b.piano(x + 12, t, q * 3, .15);
    for (const [k, i] of SWING[bar % 8]) if (k === s) b.horn(up(c, i, 0) + 12, t, q * 2.6, .2);
  } },
  { id: 'rap', name: 'Rap', title: 'Margin Call', by: 'A beat to rap over', color: '#7a3fd0', bpm: [86, 90, 70], swing: .18, gain: 0.76, play(n) {
    const { b, s, t, q, bar, mood } = n, { c } = pick(n, [ch(A - 12, m7), ch(F - 12, M7), ch(D, m7), ch(E, d7)], [ch(A - 12, m), ch(A - 12, m), ch(F - 12, M), ch(E, M)]);
    if ((mood === 2 ? [0, 6, 10] : [0, 7, 10]).includes(s)) { b.kick(t, .6); b.tone('sine', c[0] - 12, t, q * (s === 10 ? 5 : 4), .34, { hold: true, slide: s === 10 && bar % 4 === 3 ? c[0] - 14 : c[0] - 12 }); }
    if (mood === 2 ? s === 8 : s === 4 || s === 12) b.snare(t, .8);
    if (s % 2 === 0 || mood === 2) b.hat(t, s % 4 ? .4 : .6); if (mood && s === 14 || bar % 4 === 1 && s === 11) for (const k of [0, 1, 2]) b.hat(t + q * k / 3, .35);
    for (const [k, i] of [[0, 3], [3, 5], [6, 4], [8, 6], [11, 5], [14, 4]]) if (k === s && (bar % 4 < 3 || s < 9)) b.piano(up(c, i) + (mood === 2 ? 12 : 0), t, q * 3.4, .22);
    if (bar % 4 === 3 && s === 12) b.ching(t, .8);
  } },
  { id: 'classical', name: 'Classical', title: 'In the Hall of the Mountain King', by: 'Edvard Grieg, 1875', color: '#a3352a', bpm: [104, 132, 168], gain: 1.05, play(n) {
    const { b, s, t, q, bar, mood } = n, part = Math.floor(bar / 4) % 6, second = part === 2 || part === 3, root = second ? 54 : 47, line = (second ? KING2 : KING)[Math.floor(bar / 2) % 2], lift = part > 3 || mood ? 12 : 0;
    if (s % 2 === 0) { const x = line[bar % 2 * 8 + s / 2]; if (x !== 99) { b.pluck(root + x + lift, t, q * 2.4, .42); if (mood) b.pluck(root + x + 12 + lift, t, q * 1.8, .13); } }
    if (s % 8 === 0) b.bass(root - 12 - (s ? 5 : 0), t, q * 2.5, .4); if (s % 8 === 4) for (const x of second ? [4, 7] : [3, 7]) b.pluck(root + 12 + x, t, q * 1.5, .1);
    if (mood === 2) { if (s % 8 === 0) b.kick(t, .5); if (s % 8 === 4) b.snare(t, .3); if (s === 0 && bar % 4 === 0) b.crash(t, .5); }
  } },
  { id: 'edm', name: 'EDM', title: 'Short Squeeze', by: 'For your best day', color: '#0f8f9c', bpm: [122, 126, 134], gain: 1.03, play(n) {
    const { b, s, t, q, bar, mood } = n, { c } = pick(n, [ch(F, M), ch(G, M), ch(A, m), ch(C + 12, M)], [ch(A, m), ch(F, M), ch(D, m), ch(E, M)], 2), full = mood === 2 || bar % 16 >= 4;
    if (s % 4 === 0) b.kick(t, full ? .65 : .4); if (s % 4 === 2) { b.hat(t, .8, .07); b.tone('sawtooth', c[0] - 24, t, q * 1.8, .3, { cut: 600, to: 200 }); } if (full && (s === 4 || s === 12)) b.snare(t, .55);
    // The chords duck under every kick.
    if (full && s % 4 === 1) b.pad([up(c, 0), up(c, 1), up(c, 2), up(c, 3)].map(x => x + 12), t + q * .4, q * 2.3, .035, 2400);
    if ([0, 3, 6, 8, 11, 14].includes(s) || mood === 2 && s % 2) b.tone('square', up(c, [2, 4, 3, 5, 4, 6, 3, 5][s >> 1]) + 12, t, q * 1.4, .07, { cut: full ? 3000 : 1200 });
    if (bar % 16 === 3 && s >= 8) b.snare(t, .1 + s * .025); if (bar % 16 === 4 && s === 0) b.crash(t, .8);
  } },
  { id: 'ragtime', name: 'Ragtime', title: 'Railroad Rag', by: 'For the 1870s to 1920', color: '#2f7a4f', bpm: [84, 92, 104], gain: 1.42, play(n) {
    const { b, s, t, q, bar } = n, { c } = pick(n, [ch(C, M), ch(C, M), ch(G, d7), ch(G, d7), ch(C, M), ch(A, d7), ch(D, d7), ch(G, d7), ch(C, M), ch(C, d7), ch(F, M), ch(F, m), ch(C, M), ch(G, d7), ch(C, M), ch(G, d7)], [ch(A, m), ch(A, m), ch(E, d7), ch(E, d7), ch(A, m), ch(F, M), ch(D, m), ch(E, d7)]);
    if (s % 8 === 0) { b.piano(c[0] - (s ? 5 : 0) - 12, t, q * 3, .3); b.piano(c[0] - (s ? 5 : 0), t, q * 3, .16); } if (s % 8 === 4) for (const x of c.slice(1)) b.piano(x + 0, t, q * 2, .12);
    for (const [k, i] of RAG[(bar + (bar >> 2)) % 4]) if (k === s) { const x = up(c, i) + (c[0] > E ? 0 : 12); b.piano(x, t, q * 2.4, .24); if (k % 8 === 0) b.piano(x + 12, t, q * 2, .1); }
  } },
  { id: 'surf', name: 'Surf rock', title: 'Tail Fins and Oil', by: 'For 1957 to 1973', color: '#d1541f', bpm: [144, 152, 166], gain: 0.87, play(n) {
    const { b, s, t, q, bar } = n, { c, k } = pick(n, [ch(A, M), ch(A, M), ch(D, M), ch(A, M), ch(E, M), ch(D, M), ch(A, M), ch(E, M)], [ch(E, m), ch(F, M), ch(G, M), ch(F, M)]);
    if (s % 2 === 0) b.bass(c[0] - 12 + (s === 12 ? 7 : s === 14 ? 4 : 0), t, q * 1.8, .4); if (s === 0 || s === 8 || s === 10) b.kick(t, .5); if (s === 4 || s === 12) b.snare(t, .6); if (s % 2 === 0) b.hat(t, .45); if (k === 0 && s === 0 && bar % 8 === 0) b.crash(t, .4);
    // Fast picking on one string, four to a beat, then a rest.
    const run = [3, 4, 5, 4, 5, 6, 4, 99][(bar % 2) * 4 + (s >> 2)]; if (run !== 99) b.pluck(up(c, run), t, q * 1.3, s % 4 ? .15 : .24);
  } },
  { id: 'synth', name: 'Synthwave', title: 'Green Screen', by: 'For 1980 to 2000', color: '#c23a8d', bpm: [100, 108, 118], gain: 1, play(n) {
    const { b, s, t, q, bar, mood } = n, { c } = pick(n, [ch(A - 12, m), ch(F - 12, M), ch(C, M), ch(G - 12, M)], [ch(A - 12, m), ch(A - 12, m), ch(F - 12, M), ch(E - 12, M)], 2);
    if (s % 2 === 0) b.tone('sawtooth', c[0] - 12 + (s % 4 ? 12 : 0), t, q * 1.7, .26, { cut: 800, to: 250 }); if (s % 8 === 0 || mood === 2 && s % 4 === 0) b.kick(t, .8); if (s === 4 || s === 12) b.snare(t, .7); if (s % 4 === 2) b.hat(t, .5);
    if (s === 0 && bar % 2 === 0) b.pad(c.slice(1).map(x => x + 12), t, q * 31, .028, 900);
    if (bar % 8 > 1) b.tone('square', up(c, [0, 2, 4, 5, 4, 2, 3, 5][s % 8]) + 24, t, q * 1.2, .05, { cut: 2600 });
  } },
  { id: 'lofi', name: 'Lo-fi', title: 'Soft Landing', by: 'For 2008 and on', color: '#4a6fb5', bpm: [74, 78, 84], swing: .3, gain: 0.98, play(n) {
    const { b, s, t, q, bar, mood } = n, { c } = pick(n, [ch(F, M7), ch(E, m7), ch(D, m7), ch(C, M7)], [ch(D, m7), ch(58 - 12, M7), ch(G - 12, m7), ch(A - 12, d7)]);
    if (s === 0 || s === 10) for (const x of c.slice(1)) b.keys(x + 12, t, q * (s ? 5 : 9), .13); if (s === 0 || s === 7 || s === 10 && bar % 2) { b.kick(t, .65); b.bass(c[0] - 12, t, q * 4, .36); } if (s === 4 || s === 12) b.snare(t, .32); if (s % 2 === 0) b.hat(t, s % 4 ? .35 : .2);
    for (const [k, i] of [[[2, 5], [5, 6], [8, 4]], [], [[4, 6], [6, 5], [11, 4], [14, 5]], [[8, 3]]][bar % 4]) if (k === s) b.keys(up(c, i) + 12, t, q * 5, .15); if (mood === 2 && s % 2) b.hat(t, .2);
  } },
];
/** The record each look plays when nobody has chosen one. */
export const FOR: Record<string, string> = { note: 'ragtime', tape: 'jazz', board: 'surf', term: 'synth', web: 'lofi' };
export const song = (id: string) => SONGS.find(s => s.id === id) ?? SONGS[0];
/** Plays one 16th note and says how long it lasts. */
export function beat(b: Band, r: Song, step: number, t: number, mood: number) {
  const q = 15 / r.bpm[mood], s = step % 16, late = s % 2 ? (r.swing ?? 0) * q : s % 4 === 2 ? (r.swing8 ?? 0) * q * 2 : 0;
  r.play({ b, bar: Math.floor(step / 16), s, t: t + late, q, mood }); if (Math.random() < .12) b.pop(t); return q;
}
