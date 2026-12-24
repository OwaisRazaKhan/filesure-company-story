'use client';
import { useState } from 'react';
import { Section } from '@/components/layout/Section';
import { CATEGORIES, type RecordCategory } from '@/lib/data/categories';
import type { RecordView } from '@/lib/data/records';
import { FilingRecord } from './FilingRecord';
import { useRevealTarget } from './useRevealTarget';

const ABOUT: Record<RecordCategory, string> = {
  Incorporation: 'The form that created the company.',
  Accounts: 'Yearly revenue and profit. Every financial figure on this page comes from these.',
  'Annual returns': 'Yearly company details. In this file they give only the number of shareholders.',
  'Company events': 'One-off changes to directors, shares and loans. These do not cover a financial year.',
  Unreadable: 'Records with missing or invalid values.',
};

export function FilingExplorer({ records }: { records: RecordView[] }) {
  const [filter, setFilter] = useState<RecordCategory | 'All'>('All');
  useRevealTarget((id) => { if (records.some((r) => r.anchor === id)) setFilter('All'); });

  const groups = CATEGORIES.map((name) => ({ name, records: records.filter((r) => r.category === name) })).filter((g) => g.records.length > 0);
  const shown = groups.filter((g) => filter === 'All' || g.name === filter);

  return (
    <Section id="filings" title="Filing explorer" intro="Every record in the source file, with its original number and values. Open one to read it, see which findings rely on it, or check the original data." alt>
      {records.length === 0 ? <p className="text-muted">There are no filings in this file.</p> : (
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          {(['All', ...groups.map((g) => g.name)] as const).map((name) => (
            <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)} className={`min-h-11 rounded-full border px-4 text-[15px] transition-colors ${filter === name ? 'border-ink bg-ink text-surface' : 'border-line bg-surface text-muted hover:text-ink'}`}>
              {name} <span className="tabular-nums">{name === 'All' ? records.length : groups.find((g) => g.name === name)!.records.length}</span>
            </button>
          ))}
        </div>
      )}
      {shown.map((g) => (
        <section key={g.name} aria-labelledby={`group-${g.name.replace(' ', '-')}`} className="mt-12">
          <h3 id={`group-${g.name.replace(' ', '-')}`} className="text-[19px] font-medium">{g.name}</h3>
          <p className="mt-0.5 mb-5 max-w-[62ch] text-muted">{ABOUT[g.name]}</p>
          <div className="border-b border-line">{g.records.map((r) => <FilingRecord key={r.anchor} record={r} />)}</div>
        </section>
      ))}
    </Section>
  );
}
