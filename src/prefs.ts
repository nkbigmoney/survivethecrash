// What people can change about the game, with the defaults and a cleaner. No screens in here, so tests can use it.
export interface Prefs {
  /** The name on the door. Empty means "Your firm". */
  firm: string;
  mark: string;
  color: number;
  /** Draw your line on the chart in the firm's color instead of the era's. */
  own: boolean;
  look: string;
  night: string;
  /** Blue and orange instead of green and red. */
  safe: boolean;
  still: boolean;
  tape: boolean;
  /** Which news stops the clock: all of it, or only decisions. */
  stop: string;
  /** Slow the clock down on the wildest days. */
  wild: boolean;
  sound: number;
  /** The record player: whether it's on, which record, and how loud out of 100. */
  play: boolean;
  record: string;
  volume: number;
  rules: string[];
}
/** Each color twice: on light paper, and on a dark screen. White reads on every one in the first column. */
export const COLORS: [name: string, light: string, dark: string][] = [
  ['Navy', '#14213d', '#a9bdf0'], ['Blue', '#0b4fd6', '#7fb0ff'], ['Teal', '#0b6675', '#62d3e0'], ['Green', '#17603a', '#79dba6'],
  ['Red', '#b3261e', '#ff938a'], ['Orange', '#ad4a08', '#ffb066'], ['Purple', '#6b3fa0', '#cba6ff'], ['Plum', '#94265f', '#ff9fcb'],
];
export const MARKS = ['umbrella', 'initials', 'bank', 'anchor', 'lighthouse', 'mountain', 'tree', 'ship'];
export const LOOKS: [id: string, name: string][] = [['auto', 'Match the year'], ['note', 'Banknote'], ['tape', 'Ticker office'], ['board', 'Quote board'], ['term', 'Terminal'], ['web', 'Modern']];
/** Promises you make before a run. They only ever make it harder, and the daily crash ignores them so it stays the same for everyone. */
export const RULES: [id: string, name: string, how: string][] = [
  ['loan', 'No borrowing', 'The bank won’t lend to you.'],
  ['calls', 'No calling clients', 'You can’t phone people to calm them down.'],
  ['month', 'One trading day a month', 'After a day of trades, you wait four weeks.'],
];
export const RECORDS = ['auto', 'jazz', 'rap', 'classical', 'edm', 'ragtime', 'surf', 'synth', 'lofi'];
export const NAMES = ['Umbrella & Sons', 'Rainy Day Trust', 'Last Candle Capital', 'Slow Boat Savings', 'Thick Skin & Co.', 'Soft Landing Partners', 'Long Winter Trust', 'Spare Key Capital', 'Deep Breath & Daughters', 'Second Parachute', 'Tuesday Money', 'Nerves & Steel'];
export const plain = (): Prefs => ({ firm: '', mark: 'umbrella', color: 0, own: false, look: 'auto', night: 'off', safe: false, still: false, tape: true, stop: 'all', wild: true, sound: 0, play: true, record: 'auto', volume: 45, rules: [] });
/** A name that fits on the desk: no line breaks or invisible characters, 24 letters at most. */
export const cleanName = (t: unknown) => typeof t === 'string' ? [...t.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 24).join('').trim() : '';
/** Keeps what makes sense and fills in the rest, so an old or broken save still works. */
export function cleanPrefs(v: unknown): Prefs {
  const p = plain(), o = v && typeof v === 'object' ? v as Record<string, unknown> : {}, one = (x: unknown, of: string[], or: string) => of.includes(x as string) ? x as string : or, yes = (k: keyof Prefs) => typeof o[k] === 'boolean' ? o[k] as boolean : p[k] as boolean;
  return { firm: cleanName(o.firm), mark: one(o.mark, MARKS, p.mark), color: COLORS[o.color as number] && Number.isInteger(o.color) ? o.color as number : 0, own: yes('own'), look: one(o.look, LOOKS.map(l => l[0]), 'auto'), night: one(o.night, ['off', 'on', 'auto'], 'off'), safe: yes('safe'), still: yes('still'), tape: yes('tape'), stop: one(o.stop, ['all', 'ask'], 'all'), wild: yes('wild'), sound: [0, 1, 2].includes(o.sound as number) ? o.sound as number : 0, play: yes('play'), record: one(o.record, RECORDS, 'auto'), volume: typeof o.volume === 'number' && o.volume >= 0 && o.volume <= 100 ? Math.round(o.volume) : p.volume, rules: RULES.map(r => r[0]).filter(r => Array.isArray(o.rules) && o.rules.includes(r)) };
}
/** Two letters for the crest. */
export const initials = (firm: string) => { const w = firm.split(/[^\p{L}\p{N}]+/u).filter(x => x && !/^(and|of|the|co|inc|llc)$/i.test(x)); return (w.length > 1 ? [...w[0]][0] + [...w[1]][0] : [...(w[0] ?? 'My')].slice(0, 2).join('')).toUpperCase(); };
