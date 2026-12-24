'use client';
import { useRef, useState } from 'react';
import type { StoryYear } from '@/types';
import { SourceLinks } from '@/components/layout/SourceLinks';
import { StoryLine } from '@/components/charts/StoryLine';
import { keepYears, money, percent, signedPercent } from '@/lib/format';
import { BigMoney } from './Money';

type Props = { company: string; summary: string; story: StoryYear[]; problems: { id: string; title: string; years: string[] }[] };

function Fact({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="border-t border-line pt-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`text-xl tabular-nums md:text-2xl ${tone}`}>{value}</dd>
    </div>
  );
}

const growthLabel = (y: StoryYear) =>
  y.growthBasis === 'gap' ? `Revenue growth since ${y.growthFrom}` : 'Revenue growth';

export function YearStory({ company, summary, story, problems }: Props) {
  const [selected, setSelected] = useState(Math.max(0, story.length - 1));
  const years = useRef<HTMLDivElement>(null);
  const year = story[selected];

  const onKeyDown = (e: React.KeyboardEvent) => {
    const last = story.length - 1;
    const next = { ArrowRight: Math.min(last, selected + 1), ArrowLeft: Math.max(0, selected - 1), Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setSelected(next);
    years.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus({ preventScroll: true });
  };

  const related = year ? problems.filter((p) => p.years.includes(year.fy)) : [];

  return (
    <section id="story" className="wrap pt-10 pb-16 md:pt-14 md:pb-24">
      <h1 className="text-[17px] font-medium">{company}</h1>
      <p className="mt-1 max-w-[58ch] text-[17px] text-muted">{keepYears(summary)}</p>

      {year && (
        <div className="flex flex-col">
          {/* The line and the buttons share one set of equal columns, so every year fits at any screen width. */}
          <div className="mt-4 w-full min-w-0 md:order-last md:mt-6">
            <StoryLine story={story} selected={selected} onSelect={setSelected} />
            <div ref={years} role="radiogroup" aria-label="Choose a financial year" onKeyDown={onKeyDown} className="grid" style={{ gridTemplateColumns: `repeat(${story.length}, minmax(0, 1fr))` }}>
              {story.map((y, i) => (
                <button key={y.fy} type="button" role="radio" aria-checked={i === selected} aria-label={y.fy} tabIndex={i === selected ? 0 : -1} onClick={() => setSelected(i)}
                  className={`min-h-12 border-t-2 text-[clamp(11.5px,3.4vw,15px)] whitespace-nowrap transition-colors focus-visible:-outline-offset-4 ${i === selected ? 'border-ink font-semibold' : 'border-line text-muted hover:border-muted hover:text-ink'}`}>
                  {y.label}
                </button>
              ))}
            </div>
          </div>

          <div aria-live="polite" className="mt-8 md:mt-14 md:min-h-[380px]">
            <div key={year.fy} className="grid animate-appear gap-8 md:grid-cols-[minmax(0,1fr)_240px] md:gap-14">
              <div>
                <p className="text-muted">{year.revenue === null ? year.fy : `Revenue, ${year.fy}`}
                  {year.sourceId && year.sourceAnchor && <> · Filing <SourceLinks sources={[{ id: year.sourceId, anchor: year.sourceAnchor }]} /></>}
                </p>
                {year.revenue === null ? (
                  <p className="text-[clamp(42px,6.2vw,84px)] leading-none font-light tracking-[-0.04em] md:mt-3">No accounts on file</p>
                ) : (
                  <p className="-ml-[0.03em] text-[clamp(58px,11vw,140px)] leading-none font-light tracking-[-0.05em]"><BigMoney value={year.revenue} /></p>
                )}
                <p className="mt-5 max-w-[40ch] text-lg leading-[1.42] md:text-[23px]">{keepYears(year.text)}</p>
                {year.events.length > 0 && (
                  <ul className="mt-5 max-w-[60ch] space-y-1 text-[15px] text-muted">
                    {year.events.map((e) => <li key={e.source.anchor}>{e.text}. <SourceLinks sources={[e.source]} /></li>)}
                  </ul>
                )}
              </div>
              <dl className="grid grid-cols-2 content-start gap-x-6 gap-y-5 md:grid-cols-1 md:pt-7">
                {year.profit !== null && <Fact label={year.profit < 0 ? 'Loss' : 'Profit'} value={money(Math.abs(year.profit))} tone={year.profit < 0 ? 'text-negative' : ''} />}
                {year.margin !== null && <Fact label="Profit margin" value={percent(year.margin)} tone={year.margin < 0 ? 'text-negative' : ''} />}
                {year.growth !== null && year.growthBasis !== 'partial' && <Fact label={growthLabel(year)} value={signedPercent(year.growth)} tone={year.growth < 0 ? 'text-negative' : 'text-positive'} />}
                {related.length > 0 && (
                  <div className="border-t border-line pt-3">
                    <dt className="text-sm text-muted">Problems this year</dt>
                    <dd><a href={related.length === 1 ? `#${related[0]!.id}` : '#problems'} className="text-link inline-block py-1 text-warning!">{related.length} to look at</a></dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
