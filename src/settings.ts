// The settings panel. Everything applies as you press it, and all of it stays in this browser.
import { h } from './dom.ts';
import { COLORS, cleanName, LOOKS, MARKS, NAMES, plain, RULES, type Prefs } from './prefs.ts';
import { crest, redress } from './look.ts';
import { save, write } from './store.ts';
import { news, wake } from './sound.ts';

const heard = new Set<(p: Prefs) => void>();
/** Calls back whenever a setting changes. Returns a way to stop. */
export const onPrefs = (f: (p: Prefs) => void) => { heard.add(f); return () => { heard.delete(f); }; };
/** Changes a setting everywhere at once. `looks` is false for the ones you can't see. */
export function set(change: Partial<Prefs>, looks = true) { save.prefs = { ...save.prefs, ...change }; write(); if (looks) redress(); show(); heard.forEach(f => f(save.prefs)); }

let paints: (() => void)[] = [], closed = () => {};
const show = () => paints.forEach(f => f());
const live = <T extends HTMLElement>(e: T, f: (e: T) => void) => { paints.push(() => f(e)); f(e); return e; };
const press = (on: () => boolean, props: Record<string, unknown>, ...kids: Parameters<typeof h>[2][]) => live(h('button', { type: 'button', ...props }, ...kids), b => b.setAttribute('aria-pressed', String(on())));
/** A row of choices. */
const pick = <K extends keyof Prefs>(name: string, key: K, all: [Prefs[K], string][], after = () => {}) => h('div', { class: 'st-row' }, h('span', { class: 'st-l' }, name), h('div', { class: 'seg', role: 'group', 'aria-label': name }, ...all.map(([v, t]) => press(() => save.prefs[key] === v, { click: () => { set({ [key]: v } as Partial<Prefs>); after(); } }, t))));
/** A switch. */
const flip = (name: string, how: string, is: () => boolean, to: (on: boolean) => void) => h('label', { class: 'st-sw' }, live(h('input', { type: 'checkbox', change: (e: Event) => to((e.target as HTMLInputElement).checked) }), i => { i.checked = is(); }), h('span', {}, h('b', {}, name), h('span', {}, how)));
const yes = (key: 'own' | 'safe' | 'still' | 'tape' | 'wild' | 'play', name: string, how: string, not = false) => flip(name, how, () => save.prefs[key] !== not, on => set({ [key]: on !== not }));

const body = h('div', { class: 'st-in' }), box = h('dialog', { class: 'acct st', 'aria-labelledby': 'settings-h' }, h('header', {}, h('h2', { id: 'settings-h' }, 'Settings'), h('button', { type: 'button', class: 'x', 'aria-label': 'Close', click: () => box.close() }, h('span', { 'aria-hidden': 'true' }, '×'))), body);
box.addEventListener('click', e => { if (e.target === box) box.close(); }); box.addEventListener('keydown', e => e.stopPropagation());
box.addEventListener('close', () => { paints = []; body.replaceChildren(); const f = closed; closed = () => {}; f(); }); document.body.append(box);

function fill() {
  paints = [];
  const name = h('input', { type: 'text', class: 'st-name', id: 'firm-name', maxlength: 24, autocomplete: 'off', placeholder: 'Your firm', value: save.prefs.firm, input: () => set({ firm: cleanName(name.value) }), keydown: (e: KeyboardEvent) => { if (e.key === 'Enter') name.blur(); }, blur: () => { name.value = save.prefs.firm; } });
  const idea = () => { const left = NAMES.filter(n => n !== save.prefs.firm); name.value = left[Math.floor(Math.random() * left.length)]; set({ firm: name.value }); };
  const part = (title: string, ...kids: (Node | null)[]) => h('section', {}, h('h3', {}, title), ...kids.filter(k => k !== null));
  body.replaceChildren(
    part('Your firm',
      h('div', { class: 'st-door' }, live(h('span', { class: 'st-crest' }), e => e.replaceChildren(crest(64))), h('div', {}, h('label', { for: 'firm-name' }, 'Name on the door'), h('div', { class: 'st-two' }, name, h('button', { type: 'button', class: 'quiet', click: idea }, 'Suggest one')))),
      h('div', { class: 'st-row' }, h('span', { class: 'st-l' }, 'Crest'), h('div', { class: 'st-marks', role: 'group', 'aria-label': 'Crest' }, ...MARKS.map(m => { const b = press(() => save.prefs.mark === m, { 'aria-label': m[0].toUpperCase() + m.slice(1), title: m[0].toUpperCase() + m.slice(1), click: () => set({ mark: m }) }); return live(b, e => e.replaceChildren(crest(36, m))); }))),
      h('div', { class: 'st-row' }, h('span', { class: 'st-l' }, 'Color'), h('div', { class: 'st-marks', role: 'group', 'aria-label': 'Color' }, ...COLORS.map(([t, c], i) => press(() => save.prefs.color === i, { 'aria-label': t, title: t, click: () => set({ color: i }) }, h('span', { class: 'crest', style: `width:36px;height:36px;background:${c}` }))))),
      yes('own', 'Use this color on the chart', 'Otherwise your line matches the look of the year.')),
    part('How it looks',
      h('p', { class: 'st-l' }, 'Style of the desk'),
      h('div', { class: 'st-looks', role: 'group', 'aria-label': 'Style of the desk' }, ...LOOKS.map(([id, t]) => press(() => save.prefs.look === id, { class: `pick ${id === 'auto' ? 'mixed' : id}`, click: () => set({ look: id }) }, h('b', {}, t)))),
      pick('Dark mode', 'night', [['off', 'Off'], ['on', 'On'], ['auto', 'Same as my device']]), h('p', { class: 'fine' }, 'Dark mode covers the front page and the Modern style. The other styles keep their own colors.'),
      yes('safe', 'Color-blind friendly', 'Gains are blue and losses are orange, instead of green and red.'),
      yes('still', 'Less movement', 'Turns off animation and the rolling ticker.')),
    part('While you play',
      yes('play', 'Music', 'Plays on the record player in the corner, where you can change the record.'),
      pick('Sound effects', 'sound', [[0, 'Off'], [1, 'Soft'], [2, 'Loud']], () => { wake(); setTimeout(news, 80); }),
      pick('Stop the clock for', 'stop', [['all', 'All big news'], ['ask', 'Only decisions']]),
      yes('wild', 'Slow down on wild days', 'The biggest moves play out slowly enough to watch.'),
      yes('tape', 'Show the ticker', 'The strip of prices above the chart.')),
    part('House rules',
      h('p', { class: 'fine' }, 'Promises that make a run harder. They start with your next crash, and your result says you kept them. The daily crash ignores them, so it’s the same for everyone.'),
      ...RULES.map(([id, t, how]) => flip(t, how, () => save.prefs.rules.includes(id), on => set({ rules: RULES.map(r => r[0]).filter(r => r === id ? on : save.prefs.rules.includes(r)) })))),
    h('div', { class: 'st-end' }, h('button', { type: 'button', class: 'go', click: () => box.close() }, 'Done'), h('button', { type: 'button', class: 'rp-link', click: () => { if (confirm('Put every setting back to how it started? Your stars and badges stay.')) { set(plain()); fill(); } } }, 'Reset settings'), h('span', { class: 'fine' }, 'Saved in this browser only.')));
}
/** Opens the panel. `after` runs once it's closed. */
export function openSettings(after = () => {}) { if (box.open) return; closed = after; fill(); box.showModal(); body.scrollTop = 0; (box.querySelector('.x') as HTMLElement).focus(); }
export function gear(open: () => void = () => openSettings()) {
  const b = h('button', { class: 'help gear', type: 'button', 'aria-label': 'Settings', title: 'Settings', click: open });
  b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 7h7M17 7h3M4 17h3M13 17h7"/><circle cx="14" cy="7" r="2.6"/><circle cx="10" cy="17" r="2.6"/></svg>'; return b;
}
