// The screens around a challenge: sending one, the score at the end, and the page that shows two finished runs together.
import { CRASHES, type Crash } from './crashes.ts';
import { duel, fromRun, matched, pack, trace, unpack, type Rival } from './challenge.ts';
import { at, draw, years } from './chart.ts';
import { day, h, pct } from './dom.ts';
import { dateOf, SIZES, type Data, type State } from './engine.ts';
import { foot, star } from './home.ts';
import { dress } from './look.ts';
import { RULES } from './prefs.ts';
import { gear, onPrefs, openSettings } from './settings.ts';
import { save, sent } from './store.ts';
import { say } from './main.ts';

export const them = (r: Rival) => r.name || 'Your friend';
const mid = (r: Rival) => r.name || 'your friend', lower = (t: string) => t.replace(/^The /, 'the ');
export const terms = (r: Pick<Rival, 'size' | 'rules'>) => `${SIZES[r.size].name} firm${r.rules.length ? `, ${RULES.filter(x => r.rules.includes(x[0])).map(x => x[1][0].toLowerCase() + x[1].slice(1)).join(', ')}` : ''}`;
/** How a run ended, in a few words. */
export const ended = (r: Rival) => r.over === 'end' ? pct(r.unit - 1) : `Closed ${CRASHES.find(c => c.id === r.id)?.monthly ? 'in month' : 'on day'} ${r.day + 1}`;

async function send(text: string, link: string) {
  // Phones have a share sheet. Anywhere else, copying is quicker.
  if (matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function') { try { await navigator.share({ text, url: link }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text}\n${link}`); say('Link copied. Paste it to your friend.'); } catch { prompt('Copy this and send it', `${text} ${link}`); }
}
const url = (...parts: string[]) => { sent(parts[0]); return `${location.origin}/#/vs/${parts.join('/')}`; };

/** The box on the ending that sends a challenge, or sends one back. */
export function dare(c: Crash, d: Data, s: State) {
  const r = s.vs ? unpack(s.vs) : null, mine = () => fromRun(c, d, s, save.prefs.firm), who = h('p', { class: 'dare-name' });
  const what = s.daily !== undefined ? 'the daily crash' : s.blind ? 'a mystery crash' : `${lower(c.name)} of ${c.year}`, how = s.over === 'end' ? `finished at ${pct(s.unit - 1)}` : `lasted ${s.i + 1} ${c.monthly ? 'months' : 'days'}`;
  const fresh = () => send(`I ran a ${SIZES[s.size ?? 1].name.toLowerCase()} firm through ${what} and ${how}. Think you can do better?`, url(pack(mine())));
  const back = () => { const m = mine(), won = duel(m, r!); return send(won > 0 ? `I beat you on ${what}: I ${how}.` : won < 0 ? `You won on ${what}. I ${how}.` : `We tied on ${what}. I ${how}.`, url(pack(m), s.vs!)); };
  const name = () => who.replaceChildren(save.prefs.firm ? `They’ll see it’s from ${save.prefs.firm}.` : 'Your firm has no name yet, so they won’t see who it’s from. ', ...(save.prefs.firm ? [] : [h('button', { type: 'button', class: 'link', click: () => openSettings() }, 'Name your firm')])), off = onPrefs(() => who.isConnected ? name() : off()); name();
  return h('section', { class: 'dare' }, h('div', {}, h('h2', {}, r ? `Show ${mid(r)} how you did` : 'Think a friend could do better?'), h('p', {}, r ? 'The link you send back opens a chart with both of your lines.' : `They get the same crash, the same size firm${s.rules?.length ? ', the same house rules' : ''} and the same choices. At the end, both of your lines go on one chart.`), who),
    h('div', { class: 'dare-go' }, h('button', { class: 'go', type: 'button', click: r ? back : fresh }, r ? 'Send it back' : 'Challenge a friend'), r ? h('button', { class: 'quiet', type: 'button', click: fresh }, 'Challenge someone else') : null));
}

const side = (cls: string, name: string, r: Rival, won: boolean) => h('div', { class: `side ${cls}${won ? ' won' : ''}` }, h('span', { class: 'fn' }, name), h('b', {}, ended(r)), star(r.stars), h('span', { class: 'low' }, `Worst fall ${Math.round(r.worst * 100)}%`));
const reason = (a: Rival, b: Rival) => a.over === 'end' && b.over === 'end' ? 'Both firms stayed open, so the one that finished further ahead wins.' : a.over !== 'end' && b.over !== 'end' ? 'Both firms closed, so the one that lasted longer wins.' : 'Only one firm kept its doors open, and that settles it.';
/** You against the friend who sent the challenge, on your own ending. */
export function score(c: Crash, d: Data, s: State, r: Rival) {
  const me = fromRun(c, d, s, save.prefs.firm), won = duel(me, r);
  return h('section', { class: 'versus' }, h('h2', {}, won > 0 ? `You beat ${mid(r)}` : won < 0 ? `${them(r)} beat you` : `You tied with ${mid(r)}`), h('div', { class: 'sides' }, side('you', 'You', me, won > 0), side('riv', them(r), r, won < 0)), h('p', { class: 'tip' }, reason(me, r)));
}

export function broken(app: HTMLElement) {
  dress(''); document.title = 'Survive the Crash'; app.replaceChildren(h('main', { class: 'oops' }, h('h1', {}, 'Part of that link is missing'), h('p', {}, 'Some apps cut long links short. Ask your friend to send the challenge again.'), h('a', { class: 'go', href: '#/' }, 'See all the crashes')));
}
/** Two finished runs on one chart. `reply` answers `first`. Whichever one was sent from this browser is called "You". */
export async function compare(app: HTMLElement, reply: Rival, first: Rival, links: [string, string], here: () => boolean) {
  const c = CRASHES.find(x => x.id === reply.id)!, r = await fetch(`/data/${c.id}.json`); if (!r.ok) throw Error('data'); const d: Data = await r.json(); if (!here()) return;
  const own = links.map(l => save.sent.includes(l.slice(-10))), me = own[1] ? 1 : own[0] ? 0 : -1, runs = [reply, first], names = me === 1 ? [them(reply), 'You'] : me === 0 ? ['You', them(first)] : [reply.name || 'Their friend', first.name || 'The challenger'];
  // Your run keeps your color. If neither is yours, the one who sent the challenge comes first.
  const p = me === 0 ? 0 : 1, q = 1 - p, A = runs[p], B = runs[q], a = names[p], b = names[q], won = duel(A, B), n = d.t.length, end = Math.min(n - 1, Math.max(A.day, B.day)), mkt = [1]; for (let i = 1; i <= end; i++) mkt.push(mkt[i - 1] * (1 + d.r.mkt[i] / 1e5));
  const lineA = trace(A, n), lineB = trace(B, n), title = reply.blind ? 'Mystery crash' : `${c.name}, ${c.year}`, when = (i: number) => reply.blind ? `Day ${i + 1}` : day(dateOf(c, d, i)), marks = reply.blind ? [] : years(c, d);
  dress('game over', reply.blind ? 'web' : c.era); document.title = `${title} – Survive the Crash`; window.scrollTo(0, 0);
  const can = h('canvas', { class: 'chart', role: 'img', 'aria-label': `${a} against ${b}` }), tip = h('p', { class: 'tip', 'aria-live': 'polite' }, 'Move along the chart to see any day.'); let hover: number | null = null;
  const paint = () => draw({ c: can, you: lineA, mkt, n, rival: { line: lineB, name: b }, hover, marks }), val = (l: number[], i: number) => i < l.length ? pct(l[i] - 1) : 'closed';
  can.addEventListener('pointermove', e => { hover = at(can, e.clientX, n, end + 1); tip.textContent = `${when(hover)}: ${a} ${val(lineA, hover)}, ${b} ${val(lineB, hover)}, the market ${pct(mkt[hover] - 1)}`; paint(); }); can.addEventListener('pointerleave', () => { hover = null; paint(); });
  app.replaceChildren(h('header', { class: 'bar' }, h('a', { href: '#/', class: 'back', 'aria-label': 'All crashes' }, h('img', { src: '/icon.svg', alt: '', width: 30, height: 30 })), h('div', { class: 'title' }, h('h1', {}, title)), gear()),
    h('main', { class: 'done' }, h('section', { class: 'versus duel' }, h('h2', { class: 'headline' }, won ? `${won > 0 ? a : b} won` : 'It’s a tie'), h('p', { class: 'lead' }, `${terms(reply)}. ${reason(A, B)}`), h('div', { class: 'sides' }, side('you', a, A, won > 0), side('riv', b, B, won < 0))),
      h('section', { class: 'stage' }, h('div', { class: 'legend' }, h('span', { class: 'you' }, h('span', { class: 'fn' }, a), ' ', h('b', {}, pct(A.unit - 1))), h('span', { class: 'riv' }, h('span', { class: 'fn' }, b), ' ', h('b', {}, pct(B.unit - 1))), h('span', { class: 'mkt' }, 'The market ', h('b', {}, pct(mkt[end] - 1)))), can, tip),
      h('div', { class: 'acts' }, h('a', { class: 'go', href: `#/vs/${links[me === 0 ? 1 : 0]}` }, me < 0 ? 'Take them on' : 'Play against them again'), h('a', { class: 'quiet', href: '#/' }, 'All crashes'))), foot());
  requestAnimationFrame(paint); can.addEventListener('fit', paint); void document.fonts?.ready.then(paint);
}
export { matched, unpack };
