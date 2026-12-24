import type { Dataset, Figures, FilingOf, Year } from '@/types';
import type { Unit } from '@/lib/validation/schema';
import { toLakh } from './normalise';

export const isForm = <F extends Dataset['unique'][number]['form']>(form: F) => (f: Dataset['unique'][number]): f is FilingOf<F> => f.form === form;

export const fyFrom = (startYear: number) => `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
export const fyStart = (fy: string) => Number(fy.slice(0, 4));
export const fyEndDate = (fy: string) => `${fyStart(fy) + 1}-03-31`;
export const fyLabel = (fy: string) => `FY${fy.slice(5)}`;
/** Indian financial years run from 1 April to 31 March. */
export const fyOfDate = (date: string) => fyFrom(Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 4 ? 1 : 0));

const figures = (f: FilingOf<'Accounts'>, unit: Unit): Figures => ({ revenue: toLakh(f.revenue, unit), profit: toLakh(f.profit, unit) });

/** A year is suspect when it differs from BOTH neighbours, in the same direction, by more than this. */
export const SUSPECT_FACTOR = 10;
/** Another unit is accepted only if it brings the year within this factor of BOTH neighbours. */
export const PLAUSIBLE_FACTOR = 3;

/**
 * Checks a year's stated unit against the years on either side.
 * Returns a replacement only when exactly one other unit fits. The first and last years have a single
 * neighbour, so they are never corrected: one comparison is not enough evidence.
 */
export function findUnitCorrection(filing: FilingOf<'Accounts'>, before: number, after: number): Unit | null {
  const literal = toLakh(filing.revenue, filing.unit);
  if (!(literal > 0 && before > 0 && after > 0)) return null;
  const tooSmall = before / literal > SUSPECT_FACTOR && after / literal > SUSPECT_FACTOR;
  const tooBig = literal / before > SUSPECT_FACTOR && literal / after > SUSPECT_FACTOR;
  if (!tooSmall && !tooBig) return null;
  const near = (a: number, b: number) => Math.max(a / b, b / a) <= PLAUSIBLE_FACTOR;
  const fits = (['rupees', 'lakhs', 'crores'] as const).filter((unit) => {
    const value = toLakh(filing.revenue, unit);
    return unit !== filing.unit && value > 0 && near(value, before) && near(value, after);
  });
  return fits.length === 1 ? fits[0]! : null;
}

export function buildYears(data: Dataset): Year[] {
  const accounts = data.unique.filter(isForm('Accounts'));
  if (accounts.length === 0) return [];
  const starts = accounts.map((a) => fyStart(a.financial_year));
  const incorporated = data.unique.find(isForm('Incorporation'))?.date ?? null;

  const years: Year[] = [];
  for (let start = Math.min(...starts); start <= Math.max(...starts); start++) {
    const fy = fyFrom(start);
    // The latest filing for a year is the company's current statement of it.
    const versions = accounts.filter((a) => a.financial_year === fy).sort((a, b) => a.date.localeCompare(b.date) || a.index - b.index);
    const source = versions.at(-1) ?? null;
    const literal = source && figures(source, source.unit);
    const partial = incorporated !== null && fyOfDate(incorporated) === fy && incorporated.slice(5) !== '04-01';
    years.push({
      fy,
      label: fyLabel(fy),
      status: !source ? 'missing' : versions.length > 1 ? 'revised' : 'filed',
      partialMonths: partial ? Math.round(((Date.parse(fyEndDate(fy)) - Date.parse(incorporated)) / 86_400_000 + 1) / 30.44) : null,
      used: literal,
      asFiled: literal,
      source,
      superseded: versions.slice(0, -1),
      correction: null,
    });
  }

  // Compare literal figures only, so one correction can never justify another.
  const known = years.filter((y) => y.asFiled);
  known.forEach((year, i) => {
    const before = known[i - 1]?.asFiled;
    const after = known[i + 1]?.asFiled;
    if (!before || !after || !year.source) return;
    const unit = findUnitCorrection(year.source, before.revenue, after.revenue);
    if (!unit) return;
    year.used = figures(year.source, unit);
    year.correction = { from: year.source.unit, to: unit };
    year.status = 'corrected';
  });
  return years;
}
