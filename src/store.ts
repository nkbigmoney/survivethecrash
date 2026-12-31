// Progress lives in this browser, and in the account too if you sign in (account.ts).
import type { State } from './engine.ts'; import { CRASHES } from './crashes.ts'; import { blank as none, cleanSave, type Best, type Kept } from './merge.js';
import { cleanPrefs, plain, type Prefs } from './prefs.ts';
export type { Best }; interface Save extends Kept { game: State | null; speed: number; size: number; daily: [day: number, stars: number] | null; toured: boolean; greeted: boolean; /** The ends of the challenge links sent from this browser, so it knows which run is yours. */ sent: string[]; /** Settings stay in this browser and are never sent to the account. */ prefs: Prefs }
/** Is this a game that can be picked up again? */
const playable = (g: State | null) => !!g && typeof g === 'object' && CRASHES.some(c => c.id === g.id) && Number.isInteger(g.i) && !!g.own && Array.isArray(g.units) && Array.isArray(g.mkts) && g.units.length === g.i + 1 && g.mkts.length === g.i + 1 && Array.isArray(g.trades) && Array.isArray(g.notes) && (g.vs === undefined || typeof g.vs === 'string') && !g.over;
const KEY = 'survivethecrash', blank = (): Save => ({ ...none(), game: null, speed: 1, size: 1, daily: null, toured: false, greeted: false, sent: [], prefs: plain() }); export let save: Save = blank();
try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'), c = cleanSave(s); if (c) save = { ...c, game: playable(s.game) ? s.game : null, speed: [0, 1, 2].includes(s.speed) ? s.speed : 1, size: [0, 1, 2].includes(s.size) ? s.size : 1, daily: Array.isArray(s.daily) && s.daily.every(Number.isFinite) ? s.daily : null, toured: s.toured === true, greeted: s.greeted === true, sent: Array.isArray(s.sent) ? s.sent.filter((x: unknown) => typeof x === 'string' && x.length <= 10).slice(-60) : [], prefs: cleanPrefs(s.prefs) }; } catch { /* storage is off or broken: start fresh */ }
export const write = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* progress lasts for this visit */ } };
/** Remembers a challenge link this browser sent. */
export const sent = (link: string) => { const end = link.slice(-10); if (!save.sent.includes(end)) { save.sent = [...save.sent, end].slice(-60); write(); } };
export const total = () => Object.values(save.best).reduce((n, b) => n + b.stars, 0);
/** What goes to the account: results, not a game in progress. */
export const kept = (): Kept => ({ best: save.best, badges: save.badges, blind: save.blind, since: save.since });
export const replace = (k: Kept) => { Object.assign(save, k); write(); };
export const reset = () => { Object.assign(save, none(), { game: null, daily: null }); write(); };
let heard = () => {}; export const onResult = (f: () => void) => { heard = f; };
/** Call after a crash is finished, so it can be saved to the account. */
export const result = () => { write(); heard(); };
