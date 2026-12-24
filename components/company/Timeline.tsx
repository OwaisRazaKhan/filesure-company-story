import type { Anomaly, Filing, Year } from '@/types';
import { Section } from '@/components/layout/Section';
import { SourceLinks } from '@/components/layout/SourceLinks';
import { describeEvent } from '@/lib/analytics/story';
import { toLakh } from '@/lib/data/normalise';
import { fyOfDate } from '@/lib/data/years';
import { longDate, percent } from '@/lib/format';

/** One supporting calculation per event, only where the file supports it. */
function context(f: Filing, years: Year[]): string | null {
  if (f.form === 'Share allotment') return `That is ₹${(f.raised_inr / f.shares).toLocaleString('en-IN', { maximumFractionDigits: 2 })} a share.`;
  if (f.form === 'Loan registered') {
    const revenue = years.find((y) => y.fy === fyOfDate(f.date))?.used?.revenue;
    return revenue ? `Equal to ${percent((toLakh(f.amount_inr, 'rupees') / revenue) * 100)} of that year’s revenue.` : null;
  }
  return null;
}

export function Timeline({ filings, anomalies, years }: { filings: Filing[]; anomalies: Anomaly[]; years: Year[] }) {
  const events = filings.filter((f) => f.financial_year === null).sort((a, b) => a.date.localeCompare(b.date) || a.index - b.index);
  if (events.length === 0) return null;
  const disputed = anomalies.filter((a) => a.id.startsWith('loan-'));
  return (
    <Section id="people" title="People and funding" intro="In order of filing date. The file gives the date each form was filed, which may be later than the event." alt>
      <ol>
        {events.map((f) => {
          const problem = disputed.find((a) => a.sources.some((s) => s.anchor === f.anchor));
          return (
            <li key={f.anchor} className="grid gap-x-10 border-t border-line py-5 md:grid-cols-[200px_minmax(0,1fr)_auto]">
              <p className="text-muted">{longDate(f.date)}</p>
              <div>
                <p className="text-[18px] md:text-[19px]">{describeEvent(f)}</p>
                {context(f, years) && <p className="text-muted">{context(f, years)}</p>}
                {problem && <p><a href={`#${problem.id}`} className="text-link text-warning!">The order of these loan filings doesn’t add up</a></p>}
              </div>
              <SourceLinks sources={[f]} />
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
