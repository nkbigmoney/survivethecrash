// The owner's side of "Report a problem": a tab with the number of open reports, and the list behind it.
// Loaded only when the server says the signed-in account is the owner's. The server checks again on every request.
import { styles } from './report.ts';

interface Report { id: string; kind: string; text: string; page: string; device: string; at: number }
interface Box { open: Report[]; done: Report[] }
const CSS = `
.rp.rp-inbox{width:min(680px,calc(100vw - 24px))}
.rp-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 14px}
.rp .rp-top h2{margin:0}
.rp-list button{min-height:44px;margin:0;padding:0 16px;border:1px solid var(--rp-line,#c9c9d2);border-radius:var(--rp-small,10px);background:transparent;color:inherit;font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.rp-list button:focus-visible{outline:2px solid var(--rp-accent,#2458d3);outline-offset:2px}
.rp-list button:disabled{opacity:.6}
.rp-list .rp-one{padding:14px 0;border-top:1px solid var(--rp-line,#c9c9d2)}
.rp-list .rp-one p{margin:0;font-size:17px;white-space:pre-wrap;overflow-wrap:anywhere}
.rp-list .rp-one .rp-meta{margin:4px 0 10px;font-size:14px;color:var(--rp-soft,#5a5a66)}
.rp-list .rp-row{display:flex;flex-wrap:wrap;gap:8px}
.rp-list .rp-row .rp-ok{border-color:transparent;background:var(--rp-accent,#2458d3);color:var(--rp-on,#fff)}
.rp-list summary{padding:14px 0;border-top:1px solid var(--rp-line,#c9c9d2);font-weight:600;cursor:pointer}
.rt{display:inline-flex;align-items:center;gap:7px;white-space:nowrap;cursor:pointer}
.rt svg{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.rt b{min-width:20px;padding:1px 6px;border-radius:99px;background:#c5221f;color:#fff;font-size:13px;line-height:18px;font-weight:700;text-align:center}
.rt b:empty{display:none}
`;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
const ask = async (path = '', body?: unknown) => {
  const r = await fetch('/api/reports' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!r.ok && !(body && r.status === 404)) throw new Error(String(r.status));
  return r.json();
};
let styled = false;
function dress() { if (styled) return; styled = true; styles(); const s = el('style'); s.textContent = CSS; document.head.prepend(s); }

/** Draws the reports into an element. `counted` hears how many are open, now and after every change. */
export async function list(into: HTMLElement, counted: (n: number) => void = () => {}): Promise<void> {
  dress(); into.classList.add('rp-list'); into.replaceChildren(el('p', '', 'Loading…'));
  let box: Box;
  try { box = await ask(); } catch { const again = el('button', '', 'Try again'); again.onclick = () => void list(into, counted); into.replaceChildren(el('p', '', 'The reports didn’t load.'), again); return; }
  let shown = false;
  const draw = () => {
    counted(box.open.length);
    const one = (r: Report, done: boolean) => {
      const row = el('div', 'rp-one'), acts = el('div', 'rp-row'), said = el('span', 'rp-meta');
      const act = (label: string, action: string, cls = '') => {
        const b = el('button', cls, label); b.type = 'button';
        b.onclick = async () => {
          if (action === 'delete' && !confirm('Delete this report for good?')) return;
          b.disabled = true;
          try { await ask('', { review: { id: r.id, action } }); } catch { b.disabled = false; said.textContent = 'That didn’t work. Try again.'; return; }
          box.open = box.open.filter(x => x.id !== r.id); box.done = box.done.filter(x => x.id !== r.id);
          if (action === 'done') box.done.unshift(r);
          if (action === 'reopen') { box.open.push(r); box.open.sort((a, b) => b.at - a.at); }
          draw();
        };
        return b;
      };
      acts.append(done ? act('Not fixed', 'reopen') : act('Fixed', 'done', 'rp-ok'), act('Delete', 'delete'), said);
      const when = new Date(r.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
      row.append(el('p', '', r.text), el('p', 'rp-meta', [r.kind === 'idea' ? 'Idea' : 'Problem', r.page && `on ${r.page}`, r.device, when].filter(Boolean).join(', ')), acts);
      return row;
    };
    const kids: Node[] = box.open.length ? box.open.map(r => one(r, false)) : [el('p', '', 'Nothing to fix right now. Problems and ideas people send from this site show up here.')];
    if (box.done.length) { const d = el('details'); d.open = shown; d.ontoggle = () => { shown = d.open; }; d.append(el('summary', '', `Fixed (${box.done.length})`), ...box.done.map(r => one(r, true))); kids.push(d); }
    into.replaceChildren(...kids);
  };
  draw();
}

/** Turns an empty button into the "Reports" tab. It checks for new ones every five minutes while the page is on screen. */
export function mountTab(tab: HTMLButtonElement): void {
  if (tab.dataset.ready) return; tab.dataset.ready = '1';
  dress(); tab.classList.add('rt');
  tab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h13l-3 4.500 3 4.500H5"/></svg><span class="rt-word">Reports</span><b></b>';
  const n = tab.querySelector('b')!; let at = 0;
  const show = (c: number) => { n.textContent = c ? String(c) : ''; tab.setAttribute('aria-label', c ? `Reports, ${c} open` : 'Reports'); };
  show(0);
  const check = () => { if (!tab.isConnected || document.visibilityState !== 'visible' || Date.now() - at < 299e3) return; at = Date.now(); ask('?count=1').then(r => show(r.n), () => {}); };
  setTimeout(check); setInterval(check, 30e3); document.addEventListener('visibilitychange', check);
  let box: HTMLDialogElement | null = null, body: HTMLElement;
  tab.addEventListener('click', () => {
    if (!box) {
      box = el('dialog', 'rp rp-inbox'); box.setAttribute('aria-label', 'Reports');
      const top = el('div', 'rp-top'), acts = el('div', 'rp-acts'), x = el('button', 'rp-close', 'Close'); x.type = 'button'; x.onclick = () => box!.close();
      acts.append(x); top.append(el('h2', '', 'Reports'), acts); body = el('div'); box.append(top, body); document.body.append(box);
      box.addEventListener('click', e => { if (e.target === box) box!.close(); });
      for (const k of ['keydown', 'keyup', 'keypress']) box.addEventListener(k, e => e.stopPropagation());
    }
    box.showModal(); void list(body, show);
  });
}
