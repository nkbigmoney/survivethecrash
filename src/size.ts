// Picking the size of your firm, which is how hard the game is. It's on the front page's card and at the desk before you start.
import type { Crash } from './crashes.ts';
import { SIZES } from './engine.ts';
import { cash, h } from './dom.ts';
import { star } from './home.ts';
import { save, write } from './store.ts';

const ABOUT = [
  'from people who know you by name. They stay calm longer, and you have more saved for bad months.',
  'from a mix of clients. This is the standard game, and the daily crash is always this size.',
  'from people you’ve never met. They leave fast, and orders this big push prices against you.',
];
/** Three buttons and a line about the one you're on. `stars` shows what you've earned at each size. */
export function sizePick(c: Crash, stars: boolean, on: (size: number) => void = () => {}) {
  const about = h('p', { class: 'sz-about', 'aria-live': 'polite' }), by = stars ? save.best[c.id]?.by : undefined;
  const buttons = SIZES.map((z, i) => h('button', { type: 'button', click: () => { if (save.size === i) return; save.size = i; write(); show(); on(i); } }, h('b', {}, z.name), h('span', {}, z.level), by?.[i] ? star(by[i]) : null));
  const show = () => { buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === save.size))); about.textContent = `${cash(c.aum * SIZES[save.size].k)} ${ABOUT[save.size]}`; };
  show();
  return h('div', { class: 'sizes' }, h('p', { class: 'sz-q', 'aria-hidden': 'true' }, 'How big is your firm?'), h('div', { class: 'sz-row', role: 'group', 'aria-label': 'Size of your firm' }, ...buttons), about);
}
