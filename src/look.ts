// The firm's name and crest, and which look the page wears.
import { COLORS, initials } from './prefs.ts';
import { save } from './store.ts';
import { h, quiet } from './dom.ts';

export const firmName = () => save.prefs.firm || 'Your firm';

const ART: Record<string, string> = {
  umbrella: 'M12 3v1.5M3.5 13a8.5 8.5 0 0 1 17 0q-2.1-1.8-4.2 0-2.1-1.8-4.3 0-2.1-1.8-4.3 0-2.1-1.8-4.2 0zM12 13v5.5a2 2 0 0 1-4 0',
  bank: 'M3.5 9.5 12 4l8.5 5.5zM6 12.5v5M10 12.5v5M14 12.5v5M18 12.5v5M3.5 20h17',
  anchor: 'M12 8v12.5M8.5 11h7M4.5 13c.3 4.5 3.3 7.3 7.5 7.5 4.2-.2 7.2-3 7.5-7.5M12 8a2.3 2.3 0 1 0 0-4.6A2.3 2.3 0 0 0 12 8z',
  lighthouse: 'M10 9h4l1.8 11.5H8.2zM9.3 9V5.5h5.4V9M12 5.5V3M6.5 6 3.5 5M17.5 6l3-1M9.2 14.5h5.6',
  mountain: 'M2.5 19 9 7l4.2 7.3L15.5 11l6 8zM7 10.8l2 1.5 2-1.6',
  tree: 'M12 21v-4M12 3 7.3 9.5h2.2L5.5 17h13l-4-7.5h2.2z',
  ship: 'M3.5 16h17l-2.7 4.5H6.5zM12 3v13M12.5 4.5 18.5 13h-6M11.5 7l-5 6h5',
};
const NS = 'http://www.w3.org/2000/svg', make = (tag: string, a: Record<string, string>) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); return e; };
export function crest(size = 30, mark = save.prefs.mark, color = save.prefs.color) {
  const art = make('svg', { viewBox: '0 0 24 24', width: '74%', height: '74%' });
  if (ART[mark]) art.append(make('path', { d: ART[mark], fill: 'none', stroke: '#fff', 'stroke-width': '1.7', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  else { const t = make('text', { x: '12', y: '12.8', 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: '#fff', 'font-size': '14', 'font-weight': '800' }); t.textContent = initials(save.prefs.firm); art.append(t); }
  return h('span', { class: 'crest', 'aria-hidden': 'true', style: `width:${size}px;height:${size}px;background:${COLORS[color][1]}` }, art as unknown as Node);
}

const device = matchMedia('(prefers-color-scheme: dark)'), ink = document.head.appendChild(h('style'));
quiet.on = save.prefs.still;
let page = '', era = '', turn = 0;
/** Puts a page in its look: the year's own, unless someone chose another. */
export function dress(p: string, e = '') {
  page = p; era = e; const s = save.prefs, look = e && s.look !== 'auto' ? s.look : e, night = (s.night === 'on' || s.night === 'auto' && device.matches) && (p === 'home' || look === 'web' || !e);
  document.documentElement.style.background = ''; // index.html sets it, so a dark page doesn't flash white first
  document.body.className = [p, look, night && 'night', s.safe && 'safe', s.still && 'still', !s.tape && 'no-tape'].filter(Boolean).join(' ');
  quiet.on = s.still; const [, light, dark] = COLORS[s.color];
  ink.textContent = s.own ? `.game{--you:${light}!important}.game.term,.game.night{--you:${dark}!important}${s.color > 5 ? '.game{--rival:#0b6675!important}.game.term,.game.night{--rival:#62d3e0!important}' : ''}` : '';
  document.body.dataset.look = String(++turn); // tells the chart its colors may have changed
}
/** The same page again, after a setting changed. */
export function redress() { dress(page, era); requestAnimationFrame(() => { dispatchEvent(new Event('resize')); document.querySelectorAll('canvas.chart').forEach(c => c.dispatchEvent(new Event('fit'))); }); }
device.addEventListener('change', () => { if (save.prefs.night === 'auto') redress(); });
