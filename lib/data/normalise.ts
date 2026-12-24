import type { Dataset, Filing, Rejected } from '@/types';
import { fileSchema, filingSchema, type Unit } from '@/lib/validation/schema';

const LAKH: Record<Unit, number> = { rupees: 1 / 100_000, lakhs: 1, crores: 100 };

/** Rounding to 4 places removes floating-point dust (6.38 * 100 = 638.0000000000001) and keeps ₹10 precision. */
export const toLakh = (value: number, unit: Unit) => Math.round(value * LAKH[unit] * 1e4) / 1e4;

/** Accepts YYYY-MM-DD and the Indian day-first DD/MM/YYYY. Anything else, or an impossible date, is null. */
export function parseDate(text: string): { date: string; format: Filing['dateFormat'] } | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const dayFirst = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : dayFirst ? [dayFirst[3], dayFirst[2], dayFirst[1]] : [];
  if (!y || !m || !d) return null;
  const date = `${y}-${m}-${d}`;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return null;
  return { date, format: iso ? 'iso' : 'day-first' };
}

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Everything that identifies a record's content, with the date in one format. */
function fingerprint({ date, dateFormat: _f, index: _i, anchor: _a, raw: _r, filed: _d, ...content }: Filing) {
  return JSON.stringify([date, Object.entries(content).sort(([a], [b]) => a.localeCompare(b))]);
}

export function normalise(input: unknown): Dataset {
  const file = fileSchema.parse(input);
  const filings: Filing[] = [];
  const rejected: Rejected[] = [];
  const seen = new Map<string, number>();

  file.filings.forEach((raw, index) => {
    const result = filingSchema.safeParse(raw);
    if (!result.success) {
      rejected.push({ index, raw, reason: result.error.issues.map((i) => `${i.path.join('.') || 'record'}: ${i.message}`).join('; ') });
      return;
    }
    const when = parseDate(result.data.filed);
    if (!when) {
      rejected.push({ index, raw, reason: `filed: "${result.data.filed}" is not a date we can read` });
      return;
    }
    const id = result.data.id;
    const n = (seen.get(id) ?? 0) + 1;
    seen.set(id, n);
    filings.push({ ...result.data, date: when.date, dateFormat: when.format, index, raw, anchor: `filing-${id}${n > 1 ? `-${n}` : ''}` });
  });

  const unique: Filing[] = [];
  const duplicates: Dataset['duplicates'] = [];
  const conflicts: Dataset['conflicts'] = [];
  for (const f of filings) {
    const sameId = unique.filter((u) => u.id === f.id);
    const kept = sameId.find((u) => fingerprint(u) === fingerprint(f));
    if (kept) {
      duplicates.push({ kept, dropped: f });
      continue;
    }
    if (sameId[0]) conflicts.push({ a: sameId[0], b: f });
    unique.push(f);
  }
  return { company: file.company, note: file.note ?? null, filings, unique, duplicates, conflicts, rejected };
}
