import type { Crash } from './crashes.ts';
/** What each industry was called at the time. */
export function label(a: string, c: Crash): string {
  const old = c.era === 'tape', mid = c.era === 'board';
  return ({ mkt: c.id < '1900' ? 'Stocks, mostly railroads' : 'Stocks', bond: 'Government bonds', gold: 'Gold', tokyo: 'Tokyo stocks', Money: 'Banks and finance', BusEq: old ? 'Office machines' : mid ? 'Electronics' : 'Technology', Durbl: 'Cars and appliances', Enrgy: 'Oil and gas', NoDur: 'Food and clothing', Utils: 'Power companies', Manuf: 'Factories', Shops: 'Stores', Hlth: 'Medicine', Telcm: 'Phone and cable', Chems: 'Chemicals', Other: 'Everything else' } as Record<string, string>)[a] ?? a;
}
export const short = (a: string) => ({ mkt: 'Stocks', bond: 'Bonds', gold: 'Gold', tokyo: 'Tokyo', Money: 'Banks', BusEq: 'Tech', Durbl: 'Cars', Enrgy: 'Oil', NoDur: 'Food', Utils: 'Power', Manuf: 'Factories', Shops: 'Stores', Hlth: 'Medicine', Telcm: 'Phones', Chems: 'Chemicals', Other: 'Other' } as Record<string, string>)[a] ?? a;
