import '@fontsource-variable/archivo/wdth.css'; import '@fontsource/old-standard-tt/latin-700.css'; import '@fontsource/limelight/latin-400.css'; import '@fontsource/bowlby-one/latin-400.css'; import '@fontsource/ibm-plex-mono/latin-600.css'; import './style.css';
import { CRASHES } from './crashes.ts'; import { home } from './home.ts'; import { play } from './game.ts'; import { save } from './store.ts'; import { h } from './dom.ts'; import { start } from './account.ts'; import { dress } from './look.ts'; import './player.ts'; import { crashOf, today } from './daily.ts'; import { broken, compare, matched, unpack } from './versus.ts';
const app = document.getElementById('app')!; let stop: (() => void) | void, turn = 0, first = true;
export const say = (t: string) => { const s = document.getElementById('say')!; s.textContent = t; s.classList.add('on'); clearTimeout((s as { t?: number }).t); (s as { t?: number }).t = window.setTimeout(() => s.classList.remove('on'), 3600); };
/** Is the saved game the one this address is for? */
const same = (id: string, daily?: number) => { const g = save.game; return !!g && !g.vs && (daily !== undefined ? g.daily === daily : id === 'mystery' ? g.blind && g.daily === undefined : g.id === id && !g.blind); };
async function route() {
  if (typeof stop === 'function') stop(); stop = undefined; const [, page, id, how] = location.hash.split('/'), mine = ++turn, here = () => mine === turn;
  const oops = () => { dress(''); app.replaceChildren(h('main', { class: 'oops' }, h('h1', {}, 'The prices didn’t load'), h('p', {}, 'Check your connection and try again.'), h('button', { class: 'go', click: () => route() }, 'Try again'), ' ', h('a', { href: '#/' }, 'All crashes'))); };
  // A challenge from a friend, or (with two runs in the link) their answer to yours.
  if (page === 'vs') { const r = unpack(id), mineRun = how ? unpack(how) : null; if (!r || how && !(mineRun && matched(r, mineRun))) { first = false; window.scrollTo(0, 0); return broken(app); }
    try { if (mineRun) await compare(app, r, mineRun, [id, how], here); else { const done = await play(app, CRASHES.find(x => x.id === r.id)!, first && save.game?.vs === id, here, r.daily === today() ? r.daily : undefined, id); if (here()) stop = done; else done?.(); } if (here()) first = false; } catch { if (here()) oops(); } return; }
  if (page === 'play') { const daily = id === 'daily' ? today() : undefined, c = daily !== undefined ? crashOf(daily) : id === 'mystery' ? null : CRASHES.find(x => x.id === id), resume = save.game && (how === 'resume' || first && same(id, daily)); /* reloading the page keeps your place */ if (c || id === 'mystery' || resume) { try { const done = await play(app, c ?? null, !!resume, here, daily); if (here()) { stop = done; first = false; } else done?.(); } catch { if (here()) oops(); } return; } }
  first = false; window.scrollTo(0, 0); document.title = 'Survive the Crash – Run a firm through every great market crash'; stop = home(app);
}
addEventListener('hashchange', route); route(); void start(() => { if (document.body.classList.contains('home')) route(); });
