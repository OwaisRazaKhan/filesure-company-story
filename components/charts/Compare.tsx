'use client';
import { useState } from 'react';
import type { SeriesRow } from '@/types';
import { Section } from '@/components/layout/Section';
import { lakh, percent, signedPercent } from '@/lib/format';
import { YearColumns } from './YearColumns';

const growthNote = (r: SeriesRow) => (r.growthBasis === 'gap' ? `over ${r.growthYears} years` : r.growthBasis === 'partial' ? 'part-year base' : null);

export function Compare({ used, asFiled }: { used: SeriesRow[]; asFiled: SeriesRow[] }) {
  const [literal, setLiteral] = useState(false);
  const rows = literal ? asFiled : used;
  const corrected = used.filter((r) => r.status === 'corrected').map((r) => r.fy);
  if (used.length === 0) return <Section id="compare" title="Every year side by side" alt><p className="text-muted">There are no accounts to compare.</p></Section>;

  return (
    <Section id="compare" title="Every year side by side" intro="All figures are in lakh rupees. Revenue and profit have separate scales, so compare shapes within a chart, not between them." alt>
      {corrected.length > 0 && (
        <div className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div role="group" aria-label="Figures shown" className="flex rounded-full border border-line bg-surface p-1">
            {([[false, 'Corrected'], [true, 'As filed']] as const).map(([value, label]) => (
              <button key={label} type="button" aria-pressed={literal === value} onClick={() => setLiteral(value)} className={`min-h-11 rounded-full px-5 text-[15px] transition-colors ${literal === value ? 'bg-ink text-surface' : 'text-muted hover:text-ink'}`}>{label}</button>
            ))}
          </div>
          <p className="max-w-[56ch] flex-1 basis-64 text-[15px] text-muted" aria-live="polite">
            <span aria-hidden className="mr-2 inline-block size-2.5 rounded-[2px] bg-warning" />
            {literal ? `${corrected.join(', ')} with its unit taken literally. The collapse is a labelling problem, as far as we can tell.` : `${corrected.join(', ')} uses a corrected unit. Choose “As filed” to see the original.`}
          </p>
        </div>
      )}
      <h3 className="text-[19px] font-medium">Revenue</h3>
      <YearColumns rows={rows} metric="revenue" literal={literal} height={300} />
      <h3 className="mt-10 text-[19px] font-medium">Profit or loss</h3>
      <YearColumns rows={rows} metric="profit" literal={literal} height={220} />

      <table className="mt-12 w-full table-fixed text-right text-[13px] tabular-nums md:text-base">
        <caption className="sr-only">Revenue, growth, profit and margin by year, in lakh rupees</caption>
        <thead className="text-sm text-muted">
          <tr>{['Year', 'Revenue', 'Growth', 'Profit', 'Margin'].map((h, i) => <th key={h} scope="col" className={`pb-2 font-normal ${['w-[25%] text-left', 'w-[18%]', 'w-[23%]', 'w-[16%]', 'w-[18%]'][i]}`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.fy} className="border-t border-line align-top">
              <th scope="row" className="py-3 text-left font-normal">
                {r.fy}
                <span className="block text-[13px] text-muted">
                  {r.sourceAnchor ? <a href={`#${r.sourceAnchor}`} className="text-link">{r.sourceId}</a> : 'none on file'}
                  {r.status === 'revised' && ' revised'}
                  {r.status === 'corrected' && <span className="text-warning">{literal ? ' as filed' : ' corrected'}</span>}
                </span>
              </th>
              <td className="py-3">{r.revenue === null ? '–' : lakh(r.revenue)}</td>
              <td className="py-3">
                {r.growth === null ? '–' : <span className={r.growth < 0 ? 'text-negative' : ''}>{signedPercent(r.growth)}</span>}
                {growthNote(r) && <span className="block text-[13px] text-muted">{growthNote(r)}</span>}
              </td>
              <td className={`py-3 ${(r.profit ?? 0) < 0 ? 'text-negative' : ''}`}>{r.profit === null ? '–' : lakh(r.profit)}</td>
              <td className={`py-3 ${(r.margin ?? 0) < 0 ? 'text-negative' : ''}`}>{r.margin === null ? '–' : percent(r.margin)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}
