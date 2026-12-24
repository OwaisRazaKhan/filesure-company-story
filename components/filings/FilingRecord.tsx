import { ChevronRight, Plus } from 'lucide-react';
import type { RecordView } from '@/lib/data/records';
import { SourceLinks } from '@/components/layout/SourceLinks';
import { keepYears, longDate } from '@/lib/format';

export function FilingRecord({ record: r }: { record: RecordView }) {
  const date = r.date ? longDate(r.date) : 'No readable date';
  return (
    <details id={r.anchor} className="group/record scroll-mt-4 border-t border-line">
      <summary className="grid grid-cols-[minmax(0,1fr)_22px] items-center gap-x-5 py-4 md:grid-cols-[72px_minmax(0,1fr)_150px_22px]">
        <span className="hidden self-start text-muted tabular-nums md:block">{r.id}</span>
        <span>
          <span className="block font-medium">
            {keepYears(r.year ? `${r.form}, ${r.year}` : r.form)}
            {r.use && <span className="font-normal text-warning"> · {r.use.label}</span>}
          </span>
          <span className="block text-muted">{r.summary}</span>
          <span className="mt-1 block text-sm text-muted md:hidden">{r.id} · {date}</span>
        </span>
        <span className="hidden self-start text-muted md:block">{date}</span>
        <Plus size={20} aria-hidden className="text-muted transition-transform group-open/record:rotate-45" />
      </summary>

      <div className="mb-6 rounded-lg border border-line bg-surface p-5 md:ml-[92px] md:p-7">
        <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {r.fields.map((f) => <div key={f.label}><dt className="text-sm text-muted">{f.label}</dt><dd className="mt-0.5">{keepYears(f.value)}</dd></div>)}
        </dl>
        {r.use && (
          <div className="mt-6 border-t border-line pt-5">
            <h4 className="text-sm text-muted">How this site uses it</h4>
            <p className="mt-0.5">{keepYears(r.use.text)} <SourceLinks sources={r.use.related} /></p>
          </div>
        )}
        {r.findings.length > 0 && (
          <div className="mt-6 border-t border-line pt-5">
            <h4 className="text-sm text-muted">Findings that rely on this record</h4>
            <ul className="mt-0.5">{r.findings.map((f) => <li key={f.id}><a href={`#${f.id}`} className="text-link inline-block py-1">{keepYears(f.title)}</a></li>)}</ul>
          </div>
        )}
        <details className="group/json mt-6 border-t border-line pt-2">
          <summary className="flex min-h-11 items-center gap-1.5 text-[15px] text-muted hover:text-ink">
            <ChevronRight size={16} aria-hidden className="transition-transform group-open/json:rotate-90" />Original record (JSON)
          </summary>
          <pre className="mt-1 rounded-md bg-alt p-4 font-mono text-sm whitespace-pre-wrap">{r.raw}</pre>
        </details>
      </div>
    </details>
  );
}
