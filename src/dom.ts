type Kid = Node | string | number | null | undefined | false;
/** Builds an element: h('button', { class: 'big', click: fn }, 'Play'). */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (typeof v === 'function') e.addEventListener(k, v as EventListener); else if (k === 'style') e.style.cssText = String(v); else e.setAttribute(k, v === true ? '' : String(v)); }
  e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false).map(k => typeof k === 'number' ? String(k) : k as Node | string)); return e;
}
export const pct = (x: number, n = 1) => { const v = (Math.abs(x) * 100).toFixed(n); return (+v === 0 ? '' : x < 0 ? '−' : '+') + (+v).toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n }) + '%'; };
export const cash = (x: number) => { const a = Math.abs(x), s = x < 0 ? '−$' : '$'; return a >= 9.995e8 ? s + (a / 1e9).toFixed(2) + 'B' : a >= 999500 ? s + (a / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M' : a >= 1e4 ? s + Math.round(a / 1e3) + 'K' : s + Math.round(a).toLocaleString('en-US'); };
const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const day = (d: string) => { const [y, m, dd] = d.split('-').map(Number); return dd ? `${M[m - 1]} ${dd}, ${y}` : `${M[m - 1]} ${y}`; };
export const weekday = (d: string) => d.length > 7 ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(d).getUTCDay()] : '';
/** Set when someone turns animation off in the settings. */
export const quiet = { on: false };
export const calm = () => quiet.on || matchMedia('(prefers-reduced-motion: reduce)').matches;
