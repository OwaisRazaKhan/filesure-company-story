import type { Assessment as Data, Point } from '@/types';
import { Section } from '@/components/layout/Section';
import { SourceLinks } from '@/components/layout/SourceLinks';
import { keepYears } from '@/lib/format';

const Points = ({ title, items }: { title: string; items: Point[] }) =>
  items.length === 0 ? null : (
    <div>
      <h3 className="mb-4 text-[19px] font-medium">{title}</h3>
      <ul>{items.map((p) => (
        <li key={p.text} className="border-t border-line py-4">
          {keepYears(p.text)}
          {p.sources.length > 0 && <span className="mt-1 block text-[15px] text-muted">From <SourceLinks sources={p.sources} /></span>}
        </li>
      ))}</ul>
    </div>
  );

export function Assessment({ assessment }: { assessment: Data }) {
  return (
    <Section id="assessment" title="Where that leaves the company">
      <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-3">
        <Points title="What the filings show" items={assessment.facts} />
        <Points title="How we read it" items={assessment.interpretation} />
        <Points title="What they can’t show" items={assessment.unknown} />
      </div>
    </Section>
  );
}
