// Shared geometry for the critic-score chart (Projects) and its miniature (hero tile).
import data from '../data/critic-tiers.json';

export type Five = { min: number; q1: number; median: number; q3: number; max: number; count: number };
export type Tier = Five & { label: string };
export { data };

/** Log scale for sales in millions: `lo` maps to y0 (bottom), `hi` to y1 (top). */
export const logY = (y0: number, y1: number, lo = 0.015, hi = 24) => (v: number) =>
  Math.round((y0 + ((Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * (y1 - y0)) * 10) / 10;

/** The two tiers above 80 are the finding, so they are drawn in gold. */
export const isHigh = (i: number) => i >= 3;
