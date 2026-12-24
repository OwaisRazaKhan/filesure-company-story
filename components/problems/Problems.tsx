import { Plus } from 'lucide-react';
import type { Anomaly } from '@/types';
import { Section } from '@/components/layout/Section';
import { SourceLinks } from '@/components/layout/SourceLinks';
import { keepYears } from '@/lib/format';

const TONE = { High: 'text-negative', Medium: 'text-warning', Low: 'text-muted' } as const;

function Problem({ a, open, large }: { a: Anomaly; open?: boolean; large?: boolean }) {
  const rows = [['How it was found', a.detected], ['Why it matters', a.matters], ['Likely explanation', a.interpretation], ['What we can’t tell', a.unknown]] as const;
  return (
    <details id={a.id} open={open} className="group scroll-mt-4 border-t border-line">
      <summary className="flex items-start justify-between gap-6 py-6">
        <div>
          <h3 className={`font-medium ${large ? 'text-xl leading-snug md:text-2xl md:font-normal' : 'text-[18px] md:text-[19px]'}`}>{keepYears(a.title)}</h3>
          <p className="mt-1 max-w-[68ch] text-muted">{keepYears(a.summary)}</p>
          <p className="mt-2 text-sm text-muted"><span className={`font-medium ${TONE[a.severity]}`}>{a.severity} severity</span> · {a.category}</p>
        </div>
        <Plus size={22} aria-hidden className="mt-1 shrink-0 text-muted transition-transform group-open:rotate-45" />
      </summary>
      <div className="pb-10">
        <div className="grid overflow-hidden rounded-lg border border-line md:grid-cols-2">
          <div className="bg-alt p-5 md:p-6"><p className="text-sm text-muted">As filed</p><p className="mt-1 text-[17px]">{keepYears(a.asFiled)}</p></div>
          <div className="border-t border-line bg-surface p-5 md:border-t-0 md:border-l md:p-6"><p className="text-sm text-muted">What this page uses</p><p className="mt-1 text-[17px]">{keepYears(a.used)}</p></div>
        </div>
        <dl className="mt-7 grid gap-x-12 gap-y-6 md:grid-cols-2">
          {rows.map(([label, text]) => <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="mt-0.5 max-w-[60ch]">{keepYears(text)}</dd></div>)}
          {a.sources.length > 0 && <div><dt className="text-sm text-muted">Source filings</dt><dd className="mt-0.5"><SourceLinks sources={a.sources} /></dd></div>}
        </dl>
      </div>
    </details>
  );
}

export function Problems({ anomalies }: { anomalies: Anomaly[] }) {
  const [top, rest] = [anomalies.slice(0, 3), anomalies.slice(3)];
  return (
    <Section id="problems" title="What the filings don’t tell you plainly" intro={anomalies.length ? 'Some of these are errors in the data, some are missing records and some are real business events. None of them is evidence of wrongdoing.' : undefined}>
      {anomalies.length === 0 && <p className="text-muted">The checks found no problems in this file.</p>}
      <div>{top.map((a, i) => <Problem key={a.id} a={a} open={i === 0} large />)}</div>
      {rest.length > 0 && (
        <>
          <h3 className="mt-14 mb-5 text-muted">Also found</h3>
          <div className="border-b border-line">{rest.map((a) => <Problem key={a.id} a={a} />)}</div>
        </>
      )}
    </Section>
  );
}
