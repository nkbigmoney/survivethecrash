// The record player in the corner, and the stack of records it opens. It stays put while the pages behind it change.
import { h } from './dom.ts';
import { SONGS } from './band.ts';
import { onMusic, playing, record, sync, touch } from './music.ts';
import { onPrefs, set } from './settings.ts';
import { save } from './store.ts';

const disc = (cls: string) => h('span', { class: `disc ${cls}`, 'aria-hidden': 'true' }, h('i')), arm = () => h('span', { class: 'arm', 'aria-hidden': 'true' });
const button = h('button', { class: 'deck-b', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'records', click: () => open(!panel.classList.contains('on')) }, disc(''), arm());
const title = h('b'), by = h('span'), power = h('button', { class: 'go', type: 'button', click: () => { touch(); set({ play: !save.prefs.play, ...(!save.prefs.play && !save.prefs.volume ? { volume: 45 } : {}) }, false); } });
const level = h('input', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': 'Music volume', input: () => set({ volume: +level.value }, false) });
const put = (id: string) => { touch(); set({ record: id, play: true, ...(save.prefs.volume ? {} : { volume: 45 }) }, false); };
const sleeves = [h('button', { type: 'button', class: 'sleeve mixed', click: () => put('auto') }, h('i'), h('b', {}, 'Match the year')), ...SONGS.map(s => h('button', { type: 'button', class: 'sleeve', style: `--c:${s.color}`, click: () => put(s.id) }, h('i'), h('b', {}, s.name)))];
const panel = h('section', { class: 'deck-p', id: 'records', role: 'dialog', 'aria-label': 'Record player', tabindex: -1 },
  h('div', { class: 'table' }, disc('big'), arm(), h('button', { class: 'x', type: 'button', 'aria-label': 'Close', click: () => open(false) }, h('span', { 'aria-hidden': 'true' }, '×'))),
  h('p', { class: 'now', 'aria-live': 'polite' }, title, by),
  h('div', { class: 'knobs' }, power, level),
  h('div', { class: 'crate', role: 'group', 'aria-label': 'Records' }, ...sleeves));
const deck = h('div', { class: 'deck' }, panel, button); document.body.append(deck);

function open(on: boolean) { if (on === panel.classList.contains('on')) return; panel.classList.toggle('on', on); button.setAttribute('aria-expanded', String(on)); if (on) { paint(); panel.focus({ preventScroll: true }); } else if (deck.contains(document.activeElement)) button.focus({ preventScroll: true }); }
let was = '';
function paint() {
  const p = save.prefs, s = record(), on = p.play && p.volume > 0, now = [p.record, p.play, p.volume, s.id, playing()].join(); if (now === was) return; was = now;
  deck.style.setProperty('--c', s.color); deck.classList.toggle('spin', playing()); button.setAttribute('aria-label', `Record player. ${on ? `${s.name}: ${s.title}` : 'Off'}`); button.title = 'Record player';
  title.textContent = s.title; by.textContent = `${s.name}. ${s.by}`; power.textContent = on ? 'Stop' : 'Play'; level.value = String(p.volume); level.style.setProperty('--v', p.volume + '%');
  sleeves.forEach((b, i) => b.setAttribute('aria-pressed', String(p.record === (i ? SONGS[i - 1].id : 'auto'))));
}
onPrefs(() => { sync(); paint(); }); onMusic(paint); paint();
// A new page can mean a new record, even before the music gets there.
new MutationObserver(paint).observe(document.body, { attributes: true, attributeFilter: ['class'] });
addEventListener('pointerdown', e => { if (!deck.contains(e.target as Node)) open(false); });
deck.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); e.stopPropagation(); });
