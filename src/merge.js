// The shape of saved progress, and merging two devices. Plain JavaScript because api/save.js uses it too.
export const blank = () => ({ best: {}, badges: [], blind: 0, since: 0 });
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0, whole = (v, hi) => Math.round(num(v, 0, hi));
// `by` is the most stars with a small, medium and giant firm. Results from before sizes existed were medium.
const sizes = v => v.by ?? [0, v.stars, 0];
/** Keeps only what progress is made of, always in the same order. Null if it isn't progress at all. */
export function cleanSave(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null; const from = s.best && typeof s.best === 'object' && !Array.isArray(s.best) ? s.best : {};
  const best = Object.fromEntries(Object.entries(from).filter(([k, v]) => /^\d{4}$/.test(k) && v && typeof v === 'object').slice(0, 60).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => [k, { stars: whole(v.stars, 3), got: [0, 1, 2].map(i => Array.isArray(v.got) && v.got[i] === true), made: num(v.made, -1, 1e4), mkt: num(v.mkt, -1, 1e4), by: Array.isArray(v.by) ? [0, 1, 2].map(i => whole(v.by[i], 3)) : [0, whole(v.stars, 3), 0], plays: whole(v.plays, 1e6) }]));
  const badges = [...new Set((Array.isArray(s.badges) ? s.badges : []).filter(b => typeof b === 'string' && /^[a-z]{2,12}$/.test(b)))].sort().slice(0, 40);
  return { best, badges, blind: whole(s.blind, 1e6), since: num(s.since, 0, 1e14) };
}
/** The best result for each crash. If progress was erased, only what came after counts. */
export function mergeSaves(a, b) {
  if (a.since !== b.since) return cleanSave(a.since > b.since ? a : b); const best = { ...a.best };
  for (const [k, y] of Object.entries(b.best)) { const x = best[k]; if (!x) { best[k] = y; continue; } const top = y.stars > x.stars || y.stars === x.stars && y.made > x.made ? y : x; best[k] = { ...top, by: [0, 1, 2].map(i => Math.max(sizes(x)[i] ?? 0, sizes(y)[i] ?? 0)), made: Math.max(x.made, y.made), plays: Math.max(x.plays, y.plays) }; }
  return cleanSave({ best, badges: [...a.badges, ...b.badges], blind: Math.max(a.blind, b.blind), since: a.since });
}
