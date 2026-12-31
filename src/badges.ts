// Badges. Most are worked out from your results. The rest depend on how one run went, so they're saved when it ends.
import { CRASHES } from './crashes.ts';
import type { State } from './engine.ts';
import { RULES } from './prefs.ts';
import type { Kept } from './merge.js';

export interface Badge { id: string; name: string; how: string; from?: (k: Kept) => boolean; run?: (s: State) => boolean }
const open = (k: Kept) => CRASHES.filter(c => (k.best[c.id]?.stars ?? 0) > 0), won = (s: State) => s.over === 'end';
const giant = (k: Kept) => Math.max(0, ...CRASHES.map(c => k.best[c.id]?.by?.[2] ?? 0));

export const BADGES: Badge[] = [
  { id: 'open', name: 'Open for business', how: 'Keep the doors open through any crash.', from: k => open(k).length > 0 },
  { id: 'full', name: 'Full marks', how: 'Earn all three stars in one crash.', from: k => CRASHES.some(c => k.best[c.id]?.stars === 3) },
  { id: 'great', name: 'Survived 1929', how: 'Make it to the end of the Great Crash.', from: k => (k.best['1929']?.stars ?? 0) > 0 },
  { id: 'giant', name: 'Too big to fail', how: 'Keep the doors open with a giant firm.', from: k => giant(k) > 0 },
  { id: 'heavy', name: 'Heavyweight', how: 'Earn all three stars with a giant firm.', from: k => giant(k) === 3 },
  { id: 'black', name: 'In the black', how: 'Finish with a gain while the market finishes with a loss.', run: s => won(s) && s.unit > 1 && s.mkt < 1 },
  { id: 'steady', name: 'Steady hands', how: 'Make it to the end without a single trade.', run: s => won(s) && !s.trades.length },
  { id: 'liked', name: 'Well liked', how: 'Finish with client trust at 80% or more.', run: s => won(s) && s.trust >= 80 },
  { id: 'margin', name: 'Close call', how: 'Get a margin call and still make it to the end.', run: s => won(s) && s.notes.some(n => n.kind === 'margin') },
  { id: 'rules', name: 'By the book', how: 'Make it to the end with all three house rules on.', run: s => won(s) && RULES.every(r => s.rules?.includes(r[0])) },
  { id: 'daily', name: 'Daily reader', how: 'Make it to the end of a daily crash.', run: s => won(s) && s.daily !== undefined },
  { id: 'sleuth', name: 'Good memory', how: 'Name a mystery crash correctly.', from: k => k.blind > 0 },
  { id: 'eras', name: 'Five eras', how: 'Keep the doors open in a crash from every era.', from: k => new Set(open(k).map(c => c.era)).size === 5 },
  { id: 'ten', name: 'Ten down', how: 'Keep the doors open through ten different crashes.', from: k => open(k).length >= 10 },
  { id: 'all', name: 'Every crash', how: `Keep the doors open through all ${CRASHES.length}.`, from: k => open(k).length === CRASHES.length },
];
export const earned = (k: Kept) => BADGES.filter(b => b.from ? b.from(k) : k.badges.includes(b.id));
/** The badges this run earned that have to be saved. */
export const fromRun = (s: State) => BADGES.filter(b => b.run?.(s)).map(b => b.id);
