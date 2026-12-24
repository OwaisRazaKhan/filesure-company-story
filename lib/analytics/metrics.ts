import type { SeriesRow, Year } from '@/types';
import { fyStart } from '@/lib/data/years';

/** (Current - Previous) / Previous x 100. Null when the previous figure is zero or negative, where a percentage misleads. */
export const change = (current: number, previous: number) => (previous > 0 ? ((current - previous) / previous) * 100 : null);

/** Net profit / Revenue x 100. */
export const margin = (profit: number, revenue: number) => (revenue > 0 ? (profit / revenue) * 100 : null);

/** Compound annual growth rate, in percent. */
export const cagr = (from: number, to: number, years: number) => (from > 0 && to > 0 && years > 0 ? ((to / from) ** (1 / years) - 1) * 100 : null);

export type Mode = 'used' | 'asFiled';

export function buildSeries(years: Year[], mode: Mode): SeriesRow[] {
  let previous: Year | null = null;
  return years.map((year) => {
    const now = year[mode];
    const before = previous?.[mode] ?? null;
    const gap = previous ? fyStart(year.fy) - fyStart(previous.fy) : 0;
    const growth = now && before ? change(now.revenue, before.revenue) : null;
    const row: SeriesRow = {
      fy: year.fy,
      label: year.label,
      status: year.status,
      revenue: now?.revenue ?? null,
      profit: now?.profit ?? null,
      margin: now ? margin(now.profit, now.revenue) : null,
      growth,
      growthYears: gap,
      growthFrom: growth === null ? null : (previous?.fy ?? null),
      growthBasis: growth === null ? 'none' : previous?.partialMonths ? 'partial' : gap > 1 ? 'gap' : 'year',
      sourceId: year.source?.id ?? null,
      sourceAnchor: year.source?.anchor ?? null,
    };
    if (now) previous = year;
    return row;
  });
}
