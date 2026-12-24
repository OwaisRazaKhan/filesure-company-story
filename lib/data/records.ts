import type { Anomaly, Dataset, Filing, SourceRef, Year } from '@/types';
import { describeEvent } from '@/lib/analytics/story';
import { exact, longDate } from '@/lib/format';
import type { RecordCategory } from './categories';
import { toLakh } from './normalise';

/** One source record, ready to read. Values stay as filed; anything we worked out is labelled as ours. */
export type RecordView = {
  anchor: string;
  id: string;
  category: RecordCategory;
  form: string;
  date: string | null;
  year: string | null;
  summary: string;
  fields: { label: string; value: string }[];
  /** What the site does with this record, when that needs saying. */
  use: { label: string; text: string; related: SourceRef[] } | null;
  findings: { id: string; title: string }[];
  raw: string;
};

const number = (n: number) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 20 });
const rupees = (n: number) => `₹${number(n)}`;
const json = (raw: unknown) => JSON.stringify(raw, null, 2);

function categoryOf(f: Filing): RecordCategory {
  if (f.form === 'Incorporation') return 'Incorporation';
  if (f.form === 'Accounts') return 'Accounts';
  if (f.form === 'Annual return') return 'Annual returns';
  return 'Company events';
}

function summarise(f: Filing): string {
  if (f.form === 'Accounts') return `Revenue ${number(f.revenue)} ${f.unit}, ${f.profit < 0 ? 'loss' : 'profit'} ${number(Math.abs(f.profit))} ${f.unit}`;
  if (f.form === 'Annual return') return `${f.shareholders} ${f.shareholders === 1 ? 'shareholder' : 'shareholders'}`;
  return describeEvent(f) ?? f.form;
}

function details(f: Filing): RecordView['fields'] {
  switch (f.form) {
    case 'Accounts': {
      const rows = [
        { label: 'Revenue, as filed', value: `${number(f.revenue)} ${f.unit}` },
        { label: f.profit < 0 ? 'Loss, as filed' : 'Profit, as filed', value: `${number(Math.abs(f.profit))} ${f.unit}` },
      ];
      if (f.unit !== 'lakhs') rows.push({ label: 'Same figures in lakh', value: `Revenue ${exact(toLakh(f.revenue, f.unit))}, ${f.profit < 0 ? 'loss' : 'profit'} ${exact(Math.abs(toLakh(f.profit, f.unit)))}` });
      if (f.note) rows.push({ label: 'Note on the filing', value: f.note });
      return rows;
    }
    case 'Annual return': return [{ label: 'Shareholders', value: number(f.shareholders) }];
    case 'Incorporation': return [{ label: 'First directors', value: f.directors.join(', ') }, { label: 'Capital', value: rupees(f.capital_inr) }];
    case 'Share allotment': return [{ label: 'Shares issued', value: number(f.shares) }, { label: 'Money raised', value: rupees(f.raised_inr) }];
    case 'Loan registered':
    case 'Loan repaid': return [{ label: 'Lender', value: f.lender }, { label: 'Amount', value: rupees(f.amount_inr) }];
    default: return [{ label: 'Director', value: f.name }];
  }
}

function useOf(f: Filing, data: Dataset, years: Year[]): RecordView['use'] {
  const copy = data.duplicates.find((d) => d.dropped.anchor === f.anchor);
  if (copy) return { label: 'Duplicate', text: 'Not counted. It repeats', related: [copy.kept] };
  const replacedIn = years.find((y) => y.superseded.some((s) => s.anchor === f.anchor));
  if (replacedIn?.source) return { label: 'Replaced', text: `Not used in the ${replacedIn.fy} figures. Replaced by`, related: [replacedIn.source] };
  const year = years.find((y) => y.source?.anchor === f.anchor);
  if (year?.correction && year.used) return { label: 'Unit corrected', text: `Read as ${year.correction.to}, not ${year.correction.from}: revenue ${exact(year.used.revenue)}, profit ${exact(year.used.profit)}. This is our reading, not part of the filing.`, related: [] };
  if (year?.superseded.length) return { label: 'Revision', text: `Used for the ${year.fy} figures. Replaces`, related: year.superseded };
  return null;
}

/** Every record in the file, unreadable ones included, in date order. */
export function buildRecords(data: Dataset, years: Year[], anomalies: Anomaly[]): RecordView[] {
  const readable = [...data.filings]
    .sort((a, b) => a.date.localeCompare(b.date) || a.index - b.index)
    .map((f): RecordView => {
      const use = useOf(f, data, years);
      return {
        anchor: f.anchor,
        id: f.id,
        category: categoryOf(f),
        form: f.form,
        date: f.date,
        year: f.financial_year,
        summary: summarise(f),
        fields: [
          { label: 'Filing number', value: f.id },
          { label: 'Date filed', value: longDate(f.date) + (f.dateFormat === 'iso' ? '' : ` (written as ${f.filed})`) },
          { label: 'Financial year', value: f.financial_year ?? 'Not stated. This form records an event, not a year.' },
          ...details(f),
        ],
        use: use && { ...use, related: use.related.map(({ id, anchor }) => ({ id, anchor })) },
        findings: anomalies.filter((a) => a.sources.some((s) => s.anchor === f.anchor)).map(({ id, title }) => ({ id, title })),
        raw: json(f.raw),
      };
    });
  const unreadable = data.rejected.map((r): RecordView => {
    const stated = typeof r.raw === 'object' && r.raw !== null && 'id' in r.raw && typeof r.raw.id === 'string' ? r.raw.id : null;
    return {
      anchor: `record-${r.index + 1}`,
      id: stated ?? 'No number',
      category: 'Unreadable',
      form: `Record ${r.index + 1} in the file`,
      date: null,
      year: null,
      summary: 'Left out of every figure',
      fields: [{ label: 'Why it could not be read', value: r.reason }],
      use: null,
      findings: anomalies.filter((a) => a.id === 'unreadable').map(({ id, title }) => ({ id, title })),
      raw: json(r.raw),
    };
  });
  return [...readable, ...unreadable];
}
