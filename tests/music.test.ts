// The records: every one plays in every mood, stays in range, and never runs away.
import { expect, test } from 'vitest'; import { Band, beat, FOR, song, SONGS } from '../src/band.ts'; import { RECORDS } from '../src/prefs.ts'; import { CRASHES } from '../src/crashes.ts';
interface Hit { n: number; t: number; long: number; loud: number }
/** A band that writes down what it's told to play. */
function listen(id: string, mood: number, bars = 48) {
  const hits: Hit[] = [], b = Object.create(Band.prototype) as Band & Record<string, unknown>; b.tone = (_: OscillatorType, n: number, t: number, long: number, loud: number) => { hits.push({ n, t, long, loud }); }; for (const k of ['noise', 'crash', 'pop', 'hat']) (b as Record<string, unknown>)[k] = () => {};
  let t = 0; for (let i = 0; i < bars * 16; i++) t += beat(b, song(id), i, t, mood); return { hits, long: t };
}
test('there is a record for every choice and every look', () => { expect(['auto', ...SONGS.map(s => s.id)]).toEqual(RECORDS); for (const c of CRASHES) expect(SONGS.some(s => s.id === FOR[c.era])).toBe(true); });
test('every record plays real notes in every mood', () => { for (const s of SONGS) for (const mood of [0, 1, 2]) { const { hits, long } = listen(s.id, mood); expect(hits.length / long).toBeGreaterThan(3); expect(hits.length / long).toBeLessThan(45);
  for (const h of hits) { expect(Number.isFinite(h.n) && h.n > 20 && h.n < 112, `${s.id} ${h.n}`).toBe(true); expect(h.long).toBeGreaterThan(.03); expect(h.loud).toBeGreaterThan(0); expect(h.loud).toBeLessThan(1.01); expect(h.t).toBeGreaterThanOrEqual(0); } } });
test('the music changes when the market crashes', () => { for (const s of SONGS) { expect(s.bpm[1]).toBeGreaterThan(s.bpm[0]); expect(listen(s.id, 0, 8).hits.map(h => h.n)).not.toEqual(listen(s.id, 2, 8).hits.map(h => h.n)); } });
test('Grieg’s tune is written down right', () => { const all = listen('classical', 0, 2).hits.filter(h => h.loud === .42).map(h => h.n - 47); expect(all).toEqual([0, 2, 3, 5, 7, 3, 7, 6, 2, 6, 5, 1, 5]); });
