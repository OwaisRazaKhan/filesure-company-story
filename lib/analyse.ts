import { normalise } from '@/lib/data/normalise';
import { buildRecords } from '@/lib/data/records';
import { buildYears } from '@/lib/data/years';
import { detectAnomalies } from '@/lib/analytics/anomalies';
import { buildSeries } from '@/lib/analytics/metrics';
import { buildAssessment, buildStory, buildSummary } from '@/lib/analytics/story';

/** Raw JSON in, everything the page needs out. Pure, so the same input always gives the same story. */
export function analyse(input: unknown) {
  const data = normalise(input);
  const years = buildYears(data);
  const used = buildSeries(years, 'used');
  const asFiled = buildSeries(years, 'asFiled');
  const anomalies = detectAnomalies({ data, years, series: used });
  return {
    data,
    years,
    series: { used, asFiled },
    anomalies,
    records: buildRecords(data, years, anomalies),
    story: buildStory(data, years, used),
    summary: buildSummary(used),
    assessment: buildAssessment(data, years, used),
  };
}
export type Analysis = ReturnType<typeof analyse>;
