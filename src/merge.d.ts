export interface Best { stars: number; got: boolean[]; made: number; by?: number[]; mkt: number; plays: number }
export interface Kept { best: Record<string, Best>; badges: string[]; blind: number; since: number }
export const blank: () => Kept; export const cleanSave: (s: unknown) => Kept | null; export const mergeSaves: (a: Kept, b: Kept) => Kept;
