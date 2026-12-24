import type { Analysis } from '@/lib/analyse';
import { Compare } from '@/components/charts/Compare';
import { Assessment } from '@/components/company/Assessment';
import { Timeline } from '@/components/company/Timeline';
import { FilingExplorer } from '@/components/filings/FilingExplorer';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { Problems } from '@/components/problems/Problems';
import { YearStory } from './YearStory';

export function StoryPage({ analysis }: { analysis: Analysis }) {
  const { data, years, series, story, anomalies, records, summary, assessment } = analysis;
  return (
    <>
      <a href="#story" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-surface focus:px-4 focus:py-3">Skip to the story</a>
      <Header />
      <main>
        <YearStory company={data.company} summary={summary} story={story} problems={anomalies.map(({ id, title, years }) => ({ id, title, years }))} />
        <Compare used={series.used} asFiled={series.asFiled} />
        <Problems anomalies={anomalies} />
        <Timeline filings={data.unique} anomalies={anomalies} years={years} />
        <Assessment assessment={assessment} />
        <FilingExplorer records={records} />
      </main>
      <Footer note={data.note} records={records.length} />
    </>
  );
}
