// Google sign-in, so your stars follow you to other devices. Everything works without it.
import { h } from './dom.ts'; import { cleanSave, mergeSaves } from './merge.js'; import { CRASHES } from './crashes.ts'; import { kept, onResult, replace, reset, save, total } from './store.ts';
interface User { name: string; id: string; owner?: boolean }
const OWNER = 'survivethecrash-owner'; let google: string | null = null, user: User | null = null, owner = '', dirty = true, edits = 0, busy: Promise<boolean> | null = null, status = '', bad = false, onChange = () => {};
try { owner = localStorage.getItem(OWNER) ?? ''; } catch { /* storage is off */ }
const own = (id: string) => { owner = id; try { if (id) localStorage.setItem(OWNER, id); else localStorage.removeItem(OWNER); } catch { /* storage is off */ } };
// Someone signed in or out in another tab, so this tab's stars may belong to someone else.
addEventListener('storage', e => { if (e.key === OWNER && (e.newValue ?? '') !== owner && user) location.reload(); });
const say = (t: string, wrong = false) => { status = t; bad = wrong; };
async function api(path: string, method: string, body?: unknown) {
  const raw = body === undefined ? undefined : JSON.stringify(body), r = await fetch('/api/' + path, { method, headers: raw ? { 'Content-Type': 'application/json' } : {}, body: raw, keepalive: document.visibilityState === 'hidden' });
  if (!r.ok) throw Object.assign(new Error('request failed'), { status: r.status }); return r.json();
}
async function sync(): Promise<boolean> {
  if (!user) return false; if (busy) { await busy; return sync(); } const who = user.id, at = edits, was = JSON.stringify(kept());
  busy = (async () => {
    try {
      const joins = owner !== who, theirs = cleanSave((await api('save', 'POST', { save: kept(), joins })).save); if (user?.id !== who) return false;
      if (theirs && joins) save.since = theirs.since; if (theirs) replace(mergeSaves(kept(), theirs)); own(who); dirty = edits !== at; say('Your stars are saved to your account.'); return true;
    } catch (e) {
      if ((e as { status?: number }).status === 401) { user = null; say('You’ve been signed out. Sign in again to keep saving to your account.', true); } else say('Couldn’t reach your account. Your stars are still saved in this browser.', true); return false;
    } finally { busy = null; }
  })();
  const ok = await busy; paint(); if (JSON.stringify(kept()) !== was) onChange(); return ok;
}
onResult(() => { edits++; dirty = true; void sync(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && dirty && user) void sync(); });
/** Two people can share a computer, so one account's stars are never mixed into another's. */
function claim(next: User) { if (owner && owner !== next.id) { if (Object.keys(save.best).length && !confirm('This browser has stars from a different account. Remove them from this browser and sign in?')) return false; reset(); own(''); } user = next; return true; }
async function onGoogle({ credential }: { credential: string }) {
  try { const r = await api('session', 'POST', { credential }); if (!claim(r.user)) { await api('session', 'DELETE'); return; } say('Getting your stars…'); paint(); await sync(); onChange(); } catch { say('Google sign-in didn’t work. Try again.', true); paint(); }
}
type Google = { accounts: { id: { initialize(o: object): void; renderButton(e: HTMLElement, o: object): void } } }; const g = () => (window as unknown as { google: Google }).google.accounts.id;
let loading: Promise<void> | null = null;
const loadGoogle = () => loading ??= new Promise<void>((ok, no) => { const s = h('script', { src: 'https://accounts.google.com/gsi/client' }); s.onload = () => { g().initialize({ client_id: google, callback: onGoogle }); ok(); }; s.onerror = () => { loading = null; s.remove(); no(new Error('google')); }; document.head.append(s); });
async function signOut() {
  const ok = await sync(); if (!user) return paint(); // the session had already ended, so nothing was saved: keep the stars here
  if (!ok && dirty && !confirm('Your latest stars couldn’t be saved to your account. Sign out anyway and remove them from this browser?')) return;
  try { await api('session', 'DELETE'); } catch { say('Couldn’t sign out. Check your connection and try again.', true); return paint(); }
  user = null; own(''); reset(); say('Signed out. Your stars are in your account.'); paint(); onChange();
}
async function wipe() {
  if (!confirm('Delete everything saved to your account and sign out? Your stars stay in this browser.')) return; await busy;
  try { await api('save', 'DELETE'); user = null; await api('session', 'DELETE'); } catch (e) { if (user) { const out = (e as { status?: number }).status === 401; if (out) user = null; say(out ? 'You’ve been signed out, so nothing was deleted. Sign in again first.' : 'Couldn’t delete it. Try again.', true); return paint(); } } own(''); say('Your account data is deleted.'); paint();
}
const title = h('h2', { id: 'account-h' }), body = h('div'), box = h('dialog', { class: 'acct', 'aria-labelledby': 'account-h' }, h('button', { type: 'button', class: 'x', 'aria-label': 'Close', click: () => box.close() }, h('span', { 'aria-hidden': 'true' }, '×')), title, body);
box.addEventListener('click', e => { if (e.target === box) box.close(); }); box.addEventListener('keydown', e => e.stopPropagation()); document.body.append(box);
const privacy = () => h('a', { href: '/privacy' }, 'Privacy'), line = () => h('p', { role: 'status', class: bad ? 'bad' : '' }, status), slots = new Set<HTMLElement>(); let drawn = '';
/** The sign-in button for a page's header, plus the owner's Reports tab. It stays empty until the server says sign-in is ready. */
export function accountSlot() { const s = h('span', { class: 'who' }); for (const x of slots) if (!x.isConnected) slots.delete(x); slots.add(s); fill(s); return s; }
function fill(s: HTMLElement) {
  if (!google) return s.replaceChildren(); const now = user ? user.id : 'out'; if (s.dataset.now === now) return; s.dataset.now = now; let tab: HTMLButtonElement | null = null;
  if (user?.owner) { tab = h('button', { type: 'button', class: 'link' }); const t = tab; import('./inbox.ts').then(m => m.mountTab(t)).catch(() => {}); }
  s.replaceChildren(...(tab ? [tab] : []), h('button', { type: 'button', class: user ? 'link' : 'go small', click: () => { box.showModal(); paint(); } }, user ? user.name || 'Account' : 'Sign in'));
}
/** A line for the end of a crash, for people who haven't signed in. */
export const nudge = () => google && !user ? h('p', { class: 'nudge' }, 'Your stars are saved in this browser. ', h('button', { type: 'button', class: 'rp-link', click: () => { box.showModal(); paint(); } }, 'Sign in'), ' to keep them on every device.') : null;
function paint() {
  slots.forEach(fill); if (!box.open) { drawn = ''; return; } const now = JSON.stringify([user, status]); if (now === drawn) return; drawn = now; // redrawing would reload Google's button
  title.textContent = user ? user.name ? `Hi, ${user.name}` : 'Your account' : 'Sign in';
  if (user) return body.replaceChildren(line(), h('p', {}, `You have ${total()} of ${CRASHES.length * 3} stars.`), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'go', click: () => box.close() }, 'Done'), h('button', { type: 'button', class: 'quiet', click: signOut }, 'Sign out')), h('p', { class: 'fine' }, h('button', { type: 'button', class: 'rp-link', click: wipe }, 'Delete account data'), ' ', privacy()));
  const slot = h('div', { class: 'gbtn' }, 'Loading Google…'); loadGoogle().then(() => { slot.textContent = ''; g().renderButton(slot, { theme: 'outline', size: 'large', text: 'continue_with' }); }, () => { slot.textContent = 'Google didn’t load. Check your connection or ad blocker, then reload.'; });
  body.replaceChildren(...(status ? [line()] : []), h('p', {}, 'Keep your stars on every device. You can play every crash without signing in.'), slot, h('p', { class: 'fine' }, 'The game keeps your first name and an account number, never your email. ', privacy()));
}
/** Asks the server who's signed in, then fetches their stars. */
export async function start(change: () => void) { onChange = change; try { const r = await api('session', 'GET'); google = r.google; if (r.user && google && claim(r.user)) await sync(); paint(); } catch { /* no server here, such as in local development */ } }
