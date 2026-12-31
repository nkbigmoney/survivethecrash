// Settings: cleaning what's saved, and the house rules.
import { readFileSync } from 'node:fs'; import { expect, test, vi } from 'vitest';
import { cleanName, cleanPrefs, COLORS, initials, NAMES, plain, RULES } from '../src/prefs.ts'; import { CRASHES } from '../src/crashes.ts'; import * as G from '../src/engine.ts';
const by = (id: string) => CRASHES.find(c => c.id === id)!, data = (id: string): G.Data => JSON.parse(readFileSync(`public/data/${id}.json`, 'utf8'));

test('broken or old settings fall back to the defaults', () => {
  for (const v of [undefined, null, 5, 'x', [], {}, { firm: 5, mark: 'skull', color: 99, look: 'x', night: 1, sound: 9, stop: 'no', tape: 'yes', rules: 'loan', play: 1, record: 'polka', volume: 400 }, { volume: NaN }, { color: 'length' }, { color: 1.5 }]) expect(cleanPrefs(v)).toEqual(plain());
  const mine = { ...plain(), firm: 'Rainy Day Trust', mark: 'ship', color: 3, own: true, look: 'term', night: 'auto', safe: true, still: true, tape: false, stop: 'ask', wild: false, sound: 2, play: false, record: 'edm', volume: 0, rules: ['loan', 'month'] };
  expect(cleanPrefs(JSON.parse(JSON.stringify(mine)))).toEqual(mine); expect(cleanPrefs({ rules: ['month', 'nope', 'loan', 'loan'] }).rules).toEqual(['loan', 'month']);
});
test('a firm name is short and has nothing invisible in it', () => {
  expect(cleanName('  Smith \n &\u200b\u202e  Sons ')).toBe('Smith & Sons'); expect([...cleanName('🏦'.repeat(40))].length).toBe(24); expect(cleanName('   ')).toBe('');
  for (const n of NAMES) expect(cleanName(n)).toBe(n);
  expect(initials('Umbrella & Sons')).toBe('US'); expect(initials('the Bank of Ohio')).toBe('BO'); expect(initials('Éclair')).toBe('ÉC'); expect(initials('')).toBe('MY'); expect(initials('&&')).toBe('MY');
});
test('every firm color can be read on paper and on a dark screen', () => {
  const lum = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0), con = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  for (const [, light, dark] of COLORS) { for (const paper of ['#ffffff', '#eef5ea', '#f6efdb']) expect(con(light, paper)).toBeGreaterThan(4.5); for (const screen of ['#101f6b', '#18223a']) expect(con(dark, screen)).toBeGreaterThan(4.5); }
});
test('house rules hold, and a run without them is unchanged', () => {
  const c = by('2008'), d = data('2008'), s = G.begin(c, d), free = G.begin(c, d); s.rules = RULES.map(r => r[0]);
  G.borrow(c, s, 1e9); expect(s.loan).toBe(0); expect(G.maxLoan(c, free)).toBeGreaterThan(0);
  const mood = s.mood; G.call(c, d, s); expect(s.mood).toBe(mood); expect(G.canCall(d, free)).toBe(true);
  // Any number of trades on one day, then four weeks off.
  expect(G.trade(c, d, s, 'Money', 0)).not.toBe(0); expect(G.trade(c, d, s, 'BusEq', 0)).not.toBe(0); const day0 = d.t[s.i];
  G.step(c, d, s); expect(G.trade(c, d, s, 'bond', 0)).toBe(0); expect(G.resting(d, s)).toBe(28 - (d.t[1] - day0));
  while (d.t[s.i] - day0 < 28) { expect(G.resting(d, s)).toBeGreaterThan(0); G.step(c, d, s); } expect(G.resting(d, s)).toBe(0); expect(G.trade(c, d, s, 'bond', 0)).not.toBe(0);
  G.trade(c, d, free, 'Money', 0); G.step(c, d, free); expect(G.resting(d, free)).toBe(0); expect(G.trade(c, d, free, 'bond', 0)).not.toBe(0);
});
test('in the oldest crashes you can still trade every month', () => { for (const c of CRASHES.filter(c => c.monthly)) { const d = data(c.id), s = G.begin(c, d); s.rules = ['month']; G.trade(c, d, s, 'bond', 0); G.step(c, d, s); expect(G.resting(d, s)).toBe(0); } });
test('settings survive signing out, and are never part of what goes to the account', async () => {
  let all = JSON.stringify({ best: {}, prefs: { firm: 'Slow Boat Savings', sound: 1 } }); vi.stubGlobal('localStorage', { getItem: () => all, setItem: (_: string, v: string) => { all = v; } }); vi.resetModules();
  const m = await import('../src/store.ts'); expect(m.save.prefs.firm).toBe('Slow Boat Savings'); expect(JSON.stringify(m.kept())).not.toContain('Slow Boat'); m.reset(); expect(m.save.prefs.firm).toBe('Slow Boat Savings'); expect(JSON.parse(all).prefs.sound).toBe(1); vi.unstubAllGlobals();
});
