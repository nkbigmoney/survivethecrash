import '@fontsource-variable/archivo/wdth.css'; import '@fontsource/old-standard-tt/latin-700.css'; import '@fontsource/limelight/latin-400.css'; import '@fontsource/bowlby-one/latin-400.css'; import '@fontsource/ibm-plex-mono/latin-600.css'; import './style.css';
import { CRASHES } from './crashes.ts'; import { home } from './home.ts'; import { play } from './game.ts'; import { save } from './store.ts'; import { h } from './dom.ts'; import { start } from './account.ts'; import { crashOf, today } from './daily.ts';
const app = document.getElementById('app')!; let stop: (() => void) | void, turn = 0;
export const say = (t: string) => { const s = document.getElementById('say')!; s.textContent = t; s.classList.add('on'); clearTimeout((s as { t?: number }).t); (s as { t?: number }).t = window.setTimeout(() => s.classList.remove('on'), 3600); };
async function route() {
  if (typeof stop === 'function') stop(); stop = undefined; const [, page, id, how] = location.hash.split('/'), mine = ++turn, here = () => mine === turn;
  if (page === 'play') { const daily = id === 'daily' ? today() : undefined, c = daily !== undefined ? crashOf(daily) : id === 'mystery' ? null : CRASHES.find(x => x.id === id), resume = how === 'resume' && save.game; if (c || id === 'mystery' || resume) { try { const done = await play(app, c ?? null, !!resume, here, daily); if (here()) stop = done; else done?.(); } catch { if (!here()) return; document.body.className = ''; app.replaceChildren(h('main', { class: 'oops' }, h('h1', {}, 'The prices didn’t load'), h('p', {}, 'Check your connection and try again.'), h('button', { class: 'go', click: () => route() }, 'Try again'), ' ', h('a', { href: '#/' }, 'All crashes'))); } return; } }
  window.scrollTo(0, 0); document.title = 'Survive the Crash – Run a firm through every great market crash'; stop = home(app);
}
addEventListener('hashchange', route); route(); void start(() => { if (document.body.classList.contains('home')) route(); });
