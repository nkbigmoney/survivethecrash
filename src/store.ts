// Progress lives in this browser, and in the account too if you sign in (account.ts).
import type { State } from './engine.ts'; import { blank as none, cleanSave, type Best, type Kept } from './merge.js';
export type { Best }; interface Save extends Kept { game: State | null; speed: number; daily: [day: number, stars: number] | null }
const KEY = 'survivethecrash', blank = (): Save => ({ ...none(), game: null, speed: 1, daily: null }); export let save: Save = blank();
try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'), c = cleanSave(s); if (c) save = { ...c, game: s.game && typeof s.game === 'object' ? s.game : null, speed: [0, 1, 2].includes(s.speed) ? s.speed : 1, daily: Array.isArray(s.daily) && s.daily.every(Number.isFinite) ? s.daily : null }; } catch { /* storage is off or broken: start fresh */ }
export const write = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* progress lasts for this visit */ } };
export const total = () => Object.values(save.best).reduce((n, b) => n + b.stars, 0);
/** What goes to the account: results, not a game in progress. */
export const kept = (): Kept => ({ best: save.best, badges: save.badges, blind: save.blind, since: save.since });
export const replace = (k: Kept) => { Object.assign(save, k); write(); };
export const reset = () => { Object.assign(save, none(), { game: null, daily: null }); write(); };
let heard = () => {}; export const onResult = (f: () => void) => { heard = f; };
/** Call after a crash is finished, so it can be saved to the account. */
export const result = () => { write(); heard(); };
