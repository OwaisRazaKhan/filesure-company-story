import type { SourceRef } from '@/types';

/** Links to records in the filings list. The same id can appear twice, so repeats are numbered. */
export function SourceLinks({ sources }: { sources: SourceRef[] }) {
  return (
    <span className="inline-flex flex-wrap gap-x-3">
      {sources.map((s, i) => {
        const copy = sources.slice(0, i).filter((x) => x.id === s.id).length;
        return <a key={s.anchor} href={`#${s.anchor}`} className="text-link">{s.id}{copy > 0 && ' (copy)'}</a>;
      })}
    </span>
  );
}
