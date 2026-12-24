import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analyse } from '@/lib/analyse';

const raw = JSON.parse(readFileSync('data/filings.json', 'utf8'));
const { records, anomalies, assessment } = analyse(raw);
const get = (anchor: string) => records.find((r) => r.anchor === anchor)!;

describe('filing explorer records', () => {
  it('shows every record once, in the right category', () => {
    const count = (c: string) => records.filter((r) => r.category === c).length;
    expect(records).toHaveLength(19);
    expect(['Incorporation', 'Accounts', 'Annual returns', 'Company events', 'Unreadable'].map(count)).toEqual([1, 10, 3, 5, 0]);
  });
  it('keeps the original JSON intact', () => {
    const sort = (list: unknown[]) => list.map((r) => JSON.stringify(r)).sort();
    expect(sort(records.map((r) => JSON.parse(r.raw)))).toEqual(sort(raw.filings));
  });
  it('summarises values as filed, never as corrected', () => {
    expect(get('filing-S1239').summary).toBe('Revenue 8.91 lakhs, profit 0.77 lakhs');
    expect(get('filing-S1014').summary).toBe('Revenue 18,40,000 rupees, loss 3,10,000 rupees');
    expect(get('filing-S1205').summary).toBe('5 shareholders');
    expect(get('filing-S1239').use?.text).toContain('This is our reading');
  });
  it('gives no financial year to event filings', () => {
    for (const r of records.filter((x) => x.category === 'Company events' || x.category === 'Incorporation')) expect(r.year).toBeNull();
  });
  it('marks duplicates and replaced accounts', () => {
    expect(records.filter((r) => r.use).map((r) => [r.anchor, r.use!.label])).toEqual([
      ['filing-S1081-2', 'Duplicate'], ['filing-S1166', 'Replaced'], ['filing-S1171', 'Revision'], ['filing-S1239', 'Unit corrected'],
    ]);
  });
  it('links findings and records in both directions', () => {
    for (const a of anomalies) for (const s of a.sources) expect(get(s.anchor).findings.map((f) => f.id)).toContain(a.id);
    for (const p of [...assessment.facts, ...assessment.interpretation]) {
      expect(p.sources.length).toBeGreaterThan(0);
      for (const s of p.sources) expect(get(s.anchor)).toBeDefined();
    }
  });
  it('lists unreadable records instead of hiding them', () => {
    const r = analyse({ company: 'X', filings: [{ id: 'Z1', form: 'Mystery' }, 7] });
    expect(r.records.map((x) => [x.id, x.category])).toEqual([['Z1', 'Unreadable'], ['No number', 'Unreadable']]);
    expect(r.anomalies[0]!.sources.map((s) => s.anchor)).toEqual(r.records.map((x) => x.anchor));
  });
});
