'use client';
import { ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import type { SeriesRow } from '@/types';

type Props = { story: SeriesRow[]; selected: number; onSelect: (index: number) => void };

/**
 * One quiet line that always fills its parent's width. The year buttons below act as its axis labels.
 * Hidden from screen readers: the buttons, the text and the comparison table carry the same information.
 */
export function StoryLine({ story, selected, onSelect }: Props) {
  const year = story[selected];

  // Tapping anywhere in a year's column selects it, which gives phones a target taller than the button.
  const pick = (e: React.MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const index = Math.floor(((e.clientX - box.left) / box.width) * story.length);
    onSelect(Math.min(story.length - 1, Math.max(0, index)));
  };

  return (
    <div className="h-[132px] w-full min-w-0 cursor-pointer" aria-hidden onClick={pick}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={story} margin={{ top: 14, right: 0, bottom: 10, left: 0 }} accessibilityLayer={false}>
          {/* A band scale centres each point in its column, directly above its year button. */}
          <XAxis dataKey="label" scale="band" interval={0} hide />
          <YAxis hide domain={[0, 'dataMax']} />
          <Line dataKey="revenue" type="linear" stroke="var(--color-accent)" strokeWidth={2} activeDot={false} connectNulls={false} isAnimationActive={false}
            dot={({ cx, cy, index, value }) => (index === selected || value === null || cy === null ? <g key={index} /> : <circle key={index} cx={cx} cy={cy} r={2.5} fill="var(--color-accent)" />)} />
          {year?.revenue === null && <ReferenceLine x={year.label} stroke="var(--color-champagne)" strokeWidth={2} strokeDasharray="4 4" />}
          {year && year.revenue !== null && <ReferenceDot x={year.label} y={year.revenue} r={8} fill="var(--color-champagne)" stroke="var(--color-page)" strokeWidth={3} />}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
