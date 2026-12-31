import { CRASHES, EARLIER, type Crash } from './crashes.ts'; import facts from './facts.json'; import line from './line.json'; import { h, calm } from './dom.ts'; import { save, total, write } from './store.ts'; import { tour, type Tour } from './tour.ts'; import { homeSteps } from './guide.ts'; import { accountSlot } from './account.ts'; import { BADGES, earned, type Badge } from './badges.ts'; import { today } from './daily.ts'; import { sizePick } from './size.ts'; import { crest, dress } from './look.ts'; import * as music from './music.ts'; import { gear, onPrefs, openSettings } from './settings.ts';
const F = facts as Record<string, { fall: number; top: string; low: string; back: string | null; days: number }>, NS = 'http://www.w3.org/2000/svg';
const month = (d: string) => (+d.slice(0, 4) - 1871) * 12 + +d.slice(5, 7) - 1;
export const recover = (id: string) => { const f = F[id]; if (!f.back) return 'not yet'; const m = month(f.back) - month(f.top); return m < 24 ? `${m} months` : `${Math.round(m / 12)} years`; };
export const star = (n: number) => h('span', { class: 'stars', role: 'img', 'aria-label': `${n} of 3 stars` }, ...[0, 1, 2].map(i => h('i', { class: i < n ? 'on' : '' })));
const s = (tag: string, a: Record<string, string | number>) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, String(a[k])); return e; };
/** Badges as a list. With `all`, the ones you don't have yet are shown faded. */
export const badgeList = (got: Badge[], all = got) => h('ul', { class: 'badges' }, ...all.map(b => { const on = got.includes(b); return h('li', { class: on ? 'on' : '' }, h('b', {}, b.name), h('span', {}, b.how), on && all !== got ? h('i', {}, 'Earned') : null); }));
// Fetches what a crash needs before you press the button, so the desk opens at once.
const FONT: Record<string, string> = { note: '700 24px "Old Standard TT"', tape: '24px Limelight', board: '24px "Bowlby One"', term: '600 24px "IBM Plex Mono"', web: '' }, ready = new Set<string>();
function warm(c: Crash) { if (ready.has(c.id)) return; ready.add(c.id); document.head.append(h('link', { rel: 'prefetch', href: `/data/${c.id}.json` })); if (FONT[c.era]) void document.fonts?.load(FONT[c.era]).catch(() => {}); }
/** The five looks, and the crashes that wear them. */
const ERAS: [Crash['era'], string, string][] = [
  ['note', '1873 to 1920', 'Railroads, gold and no safety net'],
  ['tape', '1929 to 1946', 'The Depression, the war and a man at the ticker'],
  ['board', '1957 to 1973', 'Tail fins, Vietnam and oil'],
  ['term', '1980 to 2000', 'Green screens, big bets and the internet'],
  ['web', '2008 to 2025', 'Everything at once, on your phone'],
];
const lower = (n: string) => n.replace(/^The /, 'the ');

/** A small picture of one crash: the market after inflation, with the fall in red. */
function spark(c: Crash, W = 200, H = 56) {
  const f = F[c.id], top = month(f.top), low = Math.max(top + 1, month(f.low)), room = Math.max(5, Math.round((low - top) * .55));
  const a = Math.max(0, Math.min(top - room, month(c.from))), b = Math.min(line.length - 1, Math.max(low + room, month(c.to))), part = line.slice(a, b + 1), lo = Math.min(...part), hi = Math.max(...part);
  const x = (i: number) => (4 + (W - 8) * (i - a) / (b - a)).toFixed(1), y = (i: number) => (5 + (H - 10) * (1 - (line[i] - lo) / (hi - lo || 1))).toFixed(1);
  const path = (p: number, q: number) => { let d = ''; for (let i = p; i <= q; i++) d += `${i === p ? 'M' : 'L'}${x(i)} ${y(i)}`; return d; };
  const e = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'spark', 'aria-hidden': 'true', preserveAspectRatio: 'none' });
  e.append(s('path', { d: path(a, b) }), s('path', { d: path(top, low), class: 'cut' }));
  return e as unknown as Node;
}

export function home(app: HTMLElement) {
  dress('home'); music.scene(0);
  const next = CRASHES.find(c => c.id === '1929' && !save.best[c.id]) ?? CRASHES.find(c => !save.best[c.id]) ?? CRASHES.find(c => c.id === '1929')!;
  const g = save.game, gc = g && CRASHES.find(c => c.id === g.id), played = Object.keys(save.best).length, mine = earned(save), done = save.daily?.[0] === today() ? save.daily : null;
  let on = next;

  // 155 years of the American market, after inflation, on a scale where equal steps are equal percent moves.
  const W = 1200, H = 250, xs = (m: number) => 8 + (W - 16) * m / (line.length - 1), lg = line.map(Math.log), lo = Math.min(...lg), hi = Math.max(...lg), ys = (i: number) => 12 + (H - 24) * (1 - (lg[i] - lo) / (hi - lo));
  const path = (a: number, b: number) => { let d = ''; for (let i = a; i <= b; i++) d += `${i === a ? 'M' : 'L'}${xs(i).toFixed(1)} ${ys(i).toFixed(1)}`; return d; };
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true', preserveAspectRatio: 'none' });
  svg.append(s('path', { d: path(0, line.length - 1), class: 'all', pathLength: 1 }));
  const mids = new Map<string, number>(), falls = new Map(CRASHES.map(c => {
    const a = month(F[c.id].top), b = Math.max(a + 1, month(F[c.id].low)), p = s('path', { d: path(a, Math.min(b, line.length - 1)), class: 'fall' });
    svg.append(p); mids.set(c.id, xs((a + b) / 2) / W); return [c.id, p];
  }));
  const flag = h('div', { class: 'flag', 'aria-hidden': 'true' }), ticket = h('section', { class: 'ticket', 'aria-live': 'polite' });
  const slide = h('input', { type: 'range', class: 'scrub', min: 0, max: CRASHES.length - 1, step: 1, 'aria-label': 'Pick a crash' });
  const market = h('div', { class: 'market' }, svg as unknown as Node, flag);

  const pick = (c: Crash) => {
    on = c;
    for (const [id, p] of falls) p.classList.toggle('on', id === c.id);
    svg.append(falls.get(c.id)!);
    const f = F[c.id], best = save.best[c.id], i = CRASHES.indexOf(c), at = mids.get(c.id)!;
    slide.value = String(i); slide.style.setProperty('--v', i / (CRASHES.length - 1) * 100 + '%'); slide.setAttribute('aria-valuetext', `${c.name}, ${c.year}`);
    flag.textContent = c.year; flag.style.left = at * 100 + '%'; flag.classList.toggle('end', at > .93); flag.classList.toggle('start', at < .05);
    ticket.className = `ticket era-${c.era} ${c.era}`;
    warm(c);
    ticket.replaceChildren(
      h('div', { class: 'tk-top' }, h('b', { class: 'tk-year' }, c.year), h('span', { class: 'tk-fall' }, h('b', {}, `−${Math.round(f.fall)}%`), 'top to bottom')),
      h('h2', {}, c.name),
      h('p', { class: 'hook' }, c.hook),
      spark(c, 420, 70),
      sizePick(c, true),
      h('div', { class: 'tk-foot' }, h('a', { class: 'go', href: `#/play/${c.id}` }, best ? 'Play it again' : 'Run the firm'), best ? star(best.stars) : h('span', { class: 'tk-back' }, `Took ${recover(c.id)} to recover`)));
  };
  slide.addEventListener('input', () => pick(CRASHES[+slide.value]));
  // Moving along the chart picks the nearest crash.
  const near = (e: PointerEvent) => { const r = market.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, c = CRASHES.reduce((a, b) => Math.abs(mids.get(b.id)! - x) < Math.abs(mids.get(a.id)! - x) ? b : a); if (c !== on) pick(c); };
  market.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' ? e.buttons : true) near(e); });
  market.addEventListener('pointerdown', near);

  // The plate by the door: your firm's name and crest. Pressing it opens the settings.
  const door = h('button', { class: 'door', type: 'button', click: () => openSettings() }), plate = () => door.replaceChildren(crest(44), h('span', {}, h('b', {}, save.prefs.firm || 'Name your firm'), h('span', {}, save.prefs.firm ? 'Change your firm and settings' : 'Pick a crest, a look, sounds and house rules'))), off = onPrefs(plate);
  plate();

  const learn = () => { save.toured = false; write(); location.hash = '#/play/1929'; };
  const cardFor = (c: Crash) => {
    const b = save.best[c.id];
    return h('a', { class: `pick ${c.era}`, href: `#/play/${c.id}`, 'aria-label': `${c.name}, ${c.year}. Fell ${Math.round(F[c.id].fall)}%. ${b ? `Your best: ${b.stars} of 3 stars` : 'Not played yet'}`, pointerenter: () => warm(c), focus: () => warm(c) },
      h('span', { class: 'pk-top' }, h('b', {}, c.year), h('span', {}, `−${Math.round(F[c.id].fall)}%`)), spark(c), h('span', { class: 'pk-name' }, c.name), b ? star(b.stars) : h('span', { class: 'pk-new' }, 'Not played yet'));
  };

  app.replaceChildren(
    h('header', { class: 'top' },
      h('a', { href: '#/', class: 'brand' }, h('img', { src: '/icon.svg', alt: '', width: 34, height: 34 }), 'Survive the Crash'),
      h('nav', {}, played ? h('span', { class: 'score' }, `${total()} of ${CRASHES.length * 3} stars`) : null, h('button', { class: 'link', type: 'button', click: learn }, 'How to play'), h('a', { href: '#/play/daily', class: 'nav-daily' }, 'Daily crash'), accountSlot(), gear())),
    h('main', {},
      h('section', { class: 'hero' },
        h('div', { class: 'pitch' },
          h('h1', {}, 'Run a firm through every great crash'),
          h('p', { class: 'lead' }, `Other people’s money, real prices and real events. ${CRASHES.length} crashes, from the railroad panic of 1873 to the tariffs of 2025.`),
          g && gc && !g.over
            ? h('p', { class: 'resume' }, h('a', { class: 'go', href: '#/play/saved/resume' }, 'Pick up where you left off'), h('span', {}, g.vs ? 'You left a friend’s challenge unfinished.' : g.blind ? 'You left a mystery crash unfinished.' : `You left ${lower(gc.name)} of ${gc.year} unfinished.`))
            : h('p', { class: 'resume' }, h('button', { class: 'go', type: 'button', click: learn }, save.toured ? 'Replay the guide' : 'Show me how to play'), h('span', {}, save.toured ? 'Or pick a crash below.' : 'It takes about a minute, and you try everything yourself.')),
          door),
        ticket),
      h('section', { class: 'timeline' }, market, slide, h('p', { class: 'ends', 'aria-hidden': 'true' }, h('span', {}, '1871'), h('span', {}, 'Drag to any red drop'), h('span', {}, 'Today'))),
      h('section', { class: 'mystery' },
        h('div', { class: 'q', 'aria-hidden': 'true' }, '?'),
        h('div', {}, h('h2', {}, 'Daily crash'), h('p', {}, 'Real prices with no dates, headlines or hints. Survive it, then guess the year. Everyone gets the same one, and it changes every day.'), done ? h('p', { class: 'did' }, 'You’ve played today’s. ', star(done[1])) : null),
        h('div', { class: 'two' }, done ? null : h('a', { class: 'go', href: '#/play/daily' }, 'Play today’s'), h('a', { class: done ? 'go' : 'ghost', href: '#/play/mystery' }, 'Give me a random one'))),
      h('section', { class: 'how' }, h('h2', {}, 'Three stars in every crash'), h('div', {}, ...[
        ['Keep the doors open', 'Clients leave when they lose trust, and they take their money with them.'],
        ['Beat doing nothing', 'Finish more than 1.5 points ahead of where you’d be if you had never touched a thing.'],
        ['Stay out of the deep end', 'Never be down more than half as much as the market was.'],
      ].map(([t, p]) => h('div', {}, h('i', { class: 'one' }), h('h3', {}, t), h('p', {}, p))))),
      h('section', { class: 'book' }, h('h2', {}, `All ${CRASHES.length} crashes`), ...ERAS.map(([era, when, what]) => h('div', { class: 'shelfrow' }, h('h3', {}, when, h('span', {}, what)), h('div', { class: 'picks' }, ...CRASHES.filter(c => c.era === era).map(cardFor)))),
        h('p', { class: 'fine' }, 'Falls count dividends, so they can differ a little from the numbers you’ve heard for the Dow. The seven oldest use monthly averages, because that’s all the good records there are.')),
      h('section', { class: 'shelf' }, h('h2', {}, 'Badges', h('span', {}, `${mine.length} of ${BADGES.length}`)), badgeList(mine, BADGES)),
      h('section', { class: 'before' }, h('h2', {}, 'Before 1871'), h('p', {}, 'Reliable market records start in 1871, so these can’t be played with real prices. They’re worth reading about: ', ...EARLIER.flatMap(([y, n, w], i) => [i ? ', ' : '', h('a', { href: `https://en.wikipedia.org/wiki/${w}` }, /\d/.test(n) ? n.replace('The P', 'the P') : `${n.replace('The S', 'the S').replace('Tulip', 'tulip')} (${y})`)]), '.'))),
    foot());
  pick(on);
  // Once, on the first visit: three stops around this page, then a practice run at the desk.
  let guide: Tour | null = null, wait = 0;
  const begin = () => {
    if (document.documentElement.hasAttribute('data-intro')) { wait = window.setTimeout(begin, 200); return; }
    guide = tour(homeSteps(q => app.querySelector<HTMLElement>(q)), 'Try the practice run', done => { guide = null; save.greeted = true; write(); scrollTo(0, 0); if (done) learn(); });
  };
  if (!save.greeted && !save.toured && !played && !g) wait = window.setTimeout(begin, calm() ? 0 : 1900); // once the line has drawn itself
  slide.addEventListener('input', () => guide?.did('pick'));
  market.addEventListener('pointerdown', () => guide?.did('pick'));
  return () => { clearTimeout(wait); guide?.stop(); off(); };
}
export const foot = () => h('footer', {}, h('p', {}, 'Prices: ', h('a', { href: 'https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html' }, 'Kenneth R. French Data Library'), ' (copyright Eugene F. Fama and Kenneth R. French), ', h('a', { href: 'https://shillerdata.com' }, 'Robert Shiller'), ' and ', h('a', { href: 'https://fred.stlouisfed.org' }, 'FRED'), '. Gold prices are monthly averages, and daily bond prices are worked out from interest rates.'), h('p', {}, 'This is a history game, not investing advice. No ads and no tracking.'), h('p', { class: 'links' }, h('span', {}, 'Made by ', h('a', { href: 'https://nitinkalluru.vercel.app' }, 'Nitin Kalluru')), h('a', { href: '/privacy' }, 'Privacy'), h('a', { href: '/terms' }, 'Terms'), h('button', { type: 'button', class: 'rp-link', click: () => { const at = location.hash; import('./report.ts').then(m => m.openReport(/^#\/play\/(\d{4}|mystery|daily)$/.test(at) ? at.slice(1) : '/')).catch(() => {}); } }, 'Report a problem')));
