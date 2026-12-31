// The guided tour: it lights up one part of the page at a time, says what it does, and waits while you try it.
import { h, calm } from './dom.ts';

export interface Step {
  /** The part to light up. Null puts the card in the middle of the page. */
  at: () => HTMLElement | null;
  title: string;
  text: string;
  /** Something to do, and the signal that says it's done (see `did`). */
  ask?: string;
  wait?: string;
  /** What to say once it's done. */
  then?: string;
  before?: () => void;
}
export interface Tour { did(signal: string): void; stop(): void }

const GAP = 14, EDGE = 12;
/** How much of the bottom of the screen the phone's fixed controls take up. */
const foot = (t: HTMLElement | null) => { const c = document.querySelector<HTMLElement>('.ctl'); return c && !(t && (c.contains(t) || t.closest('.deck'))) && getComputedStyle(c).position === 'fixed' ? c.offsetHeight : 0; };

export function tour(steps: Step[], last: string, end: (finished: boolean) => void): Tour {
  let k = 0, on = true, raf = 0, target: HTMLElement | null = null, was = '';
  const hole = h('div', { class: 'tour-hole', 'aria-hidden': 'true' });
  const card = h('section', { class: 'tour', role: 'dialog', 'aria-label': 'How to play', tabindex: -1 });
  document.body.append(hole, card);

  /** Follows the lit part as the page scrolls or changes size. */
  const place = () => {
    if (!on) return;
    raf = requestAnimationFrame(place);
    const W = innerWidth, H = innerHeight, r = target?.getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight;
    const now = [W, H, cw, ch, r && [r.left, r.top, r.width, r.height].map(Math.round)].join();
    if (now === was) return;
    was = now;
    if (!r || !r.width) {
      hole.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0`;
      card.style.transform = `translate(${Math.round((W - cw) / 2)}px,${Math.round((H - ch) / 2)}px)`;
      return;
    }
    const top = Math.max(4, r.top - 6), bottom = Math.min(H - 4 - foot(target), r.bottom + 6), left = Math.max(4, r.left - 6), right = Math.min(W - 4, r.right + 6);
    hole.style.cssText = `left:${left}px;top:${top}px;width:${right - left}px;height:${Math.max(0, bottom - top)}px`;
    const mid = (a: number, b: number, size: number, max: number) => Math.min(max - size - EDGE, Math.max(EDGE, (a + b - size) / 2));
    let x: number, y: number;
    if (left - GAP - cw >= EDGE && right - left < W * .6) { x = left - GAP - cw; y = mid(top, Math.min(bottom, top + ch * 1.4), ch, H); }
    else if (bottom + GAP + ch <= H - EDGE) { x = mid(left, right, cw, W); y = bottom + GAP; }
    else if (top - GAP - ch >= EDGE) { x = mid(left, right, cw, W); y = top - GAP - ch; }
    else if (right + GAP + cw <= W - EDGE) { x = right + GAP; y = mid(top, bottom, ch, H); }
    else { x = mid(left, right, cw, W); y = (top + bottom) / 2 > H * .62 ? EDGE : H - ch - EDGE; }
    card.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  };

  const show = (to: number) => {
    k = to;
    const s = steps[k], final = k === steps.length - 1;
    s.before?.();
    target = s.at();
    was = '';
    if (target) {
      const bar = document.querySelector<HTMLElement>('.bar')?.offsetHeight ?? 0, r = target.getBoundingClientRect();
      if (!target.closest('.ctl,.deck') && (r.top < bar + 8 || r.bottom > innerHeight - 8 - foot(target))) scrollTo({ top: Math.max(0, scrollY + r.top - bar - 16), behavior: calm() ? 'auto' : 'smooth' });
    }
    const next = h('button', { class: 'go', type: 'button', click: () => final ? stop(true) : show(k + 1) }, final ? last : 'Next');
    card.replaceChildren(
      h('p', { class: 'tour-n' }, `${k + 1} of ${steps.length}`),
      h('h2', {}, s.title),
      h('p', {}, s.text),
      s.ask ? h('p', { class: 'tour-ask', role: 'status' }, s.ask) : '',
      h('div', { class: 'tour-acts' },
        next,
        k ? h('button', { class: 'quiet', type: 'button', click: () => show(k - 1) }, 'Back') : '',
        final ? '' : h('button', { class: 'tour-skip', type: 'button', click: () => stop(false) }, 'Skip the guide')),
      h('div', { class: 'tour-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${(k + 1) / steps.length * 100}%` })));
    next.focus({ preventScroll: true });
  };

  // While the tour is open, only the lit part and the card can be used.
  const inside = (n: EventTarget | null) => n instanceof Node && (card.contains(n) || !!target?.contains(n) && !!steps[k].wait);
  const block = (e: Event) => { if (!inside(e.target)) { e.preventDefault(); e.stopPropagation(); } };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return stop(false); }
    if (e.key === 'ArrowRight' && card.contains(e.target as Node)) { e.stopPropagation(); if (k < steps.length - 1) show(k + 1); return; }
    if (e.key === 'ArrowLeft' && card.contains(e.target as Node)) { e.stopPropagation(); if (k) show(k - 1); return; }
    if (e.key !== 'Tab' && !inside(e.target)) { e.preventDefault(); e.stopPropagation(); }
  };
  const focus = (e: FocusEvent) => { if (!inside(e.target)) card.focus({ preventScroll: true }); };
  const kinds = ['pointerdown', 'mousedown', 'click', 'touchstart'] as const;
  for (const t of kinds) addEventListener(t, block, { capture: true, passive: false });
  addEventListener('keydown', key, true);
  document.addEventListener('focusin', focus);

  function stop(finished: boolean) {
    if (!on) return;
    on = false;
    cancelAnimationFrame(raf);
    for (const t of kinds) removeEventListener(t, block, { capture: true });
    removeEventListener('keydown', key, true);
    document.removeEventListener('focusin', focus);
    hole.remove();
    card.remove();
    end(finished);
  }
  show(0);
  place();
  return {
    did(signal) {
      const s = steps[k];
      if (!on || s.wait !== signal) return;
      const p = card.querySelector('.tour-ask');
      if (p && !p.classList.contains('ok')) { p.classList.add('ok'); p.textContent = s.then ?? 'Nice.'; was = ''; }
    },
    stop: () => { if (on) { end = () => {}; stop(false); } },
  };
}
