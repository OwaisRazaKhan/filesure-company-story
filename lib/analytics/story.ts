import type { Assessment, Dataset, Filing, Point, SeriesRow, SourceRef, StoryYear, Year } from '@/types';
import { list, money, monthYear, percent } from '@/lib/format';
import { toLakh } from '@/lib/data/normalise';
import { fyOfDate, fyStart, isForm } from '@/lib/data/years';
import { cagr } from './metrics';

const result = (profit: number) => (profit < 0 ? `a loss of ${money(Math.abs(profit))}` : `a profit of ${money(profit)}`);

export function describeEvent(f: Filing): string | null {
  switch (f.form) {
    case 'Incorporation': return `Incorporated with ${list(f.directors)} as directors and capital of ${money(toLakh(f.capital_inr, 'rupees'))}`;
    case 'Share allotment': return `Raised ${money(toLakh(f.raised_inr, 'rupees'))} by issuing ${f.shares.toLocaleString('en-IN')} shares`;
    case 'Loan registered': return `Loan of ${money(toLakh(f.amount_inr, 'rupees'))} from ${f.lender} registered`;
    case 'Loan repaid': return `Loan of ${money(toLakh(f.amount_inr, 'rupees'))} from ${f.lender} marked repaid`;
    case 'Director left': return `${f.name} left as director`;
    case 'Director joined': return `${f.name} joined as director`;
    default: return null;
  }
}

function describeYear(year: Year, row: SeriesRow, earlier: SeriesRow[]): string {
  if (row.revenue === null || row.profit === null) return 'The file has no accounts for this year. The gap is left open, not estimated.';
  const before = earlier.filter((r) => r.profit !== null).at(-1);
  const out: string[] = [];

  if (year.correction && year.source) out.push(`Filed as ${year.source.revenue} ${year.correction.from}, which we read as ${year.source.revenue} ${year.correction.to}.`);
  if (!before) out.push(year.partialMonths ? `The first accounts, covering about ${year.partialMonths} months.` : 'The first accounts on file.');
  else if (before.profit !== null && row.growth !== null) {
    const direction = row.growth < 0 ? 'fell' : 'grew';
    if (row.growthBasis === 'year') out.push(`Revenue ${direction} ${percent(Math.abs(row.growth))}.`);
    else if (row.growthBasis === 'gap') out.push(`Revenue was ${percent(Math.abs(row.growth))} ${row.growth < 0 ? 'below' : 'above'} ${before.fy}, ${row.growthYears === 2 ? 'two' : row.growthYears} years earlier.`);
    else out.push('The first full year.');
  }

  if (!before || before.profit === null) out.push(`The company made ${result(row.profit)}.`);
  else if (before.profit > 0 && row.profit < 0) out.push(`${result(before.profit).replace(/^a/, 'A')} became ${result(row.profit)}. The filings do not say why.`);
  else if (before.profit < 0 && row.profit > 0) out.push(earlier.some((r) => (r.profit ?? 0) > 0) ? `The company was back in profit, at ${money(row.profit)}.` : `The company made its first profit, ${money(row.profit)}.`);
  else if (row.profit !== before.profit) out.push(`${row.profit < 0 ? 'The loss' : 'Profit'} ${Math.abs(row.profit) > Math.abs(before.profit) ? 'grew' : 'shrank'} to ${money(Math.abs(row.profit))}.`);

  const all = earlier.filter((r) => r.revenue !== null);
  if (all.length > 2 && all.every((r) => r.revenue! < row.revenue! && (r.profit ?? 0) < row.profit!)) out.push('Both figures are the highest on file so far.');
  return out.join(' ');
}

export function buildStory(data: Dataset, years: Year[], series: SeriesRow[]): StoryYear[] {
  const events = data.unique.filter((f) => f.financial_year === null).sort((a, b) => a.date.localeCompare(b.date) || a.index - b.index);
  return series.map((row, i) => ({
    ...row,
    text: describeYear(years[i]!, row, series.slice(0, i)),
    events: events.filter((f) => fyOfDate(f.date) === row.fy).map((f) => ({ text: `${describeEvent(f)}, filed ${monthYear(f.date)}`, source: { id: f.id, anchor: f.anchor } })),
  }));
}

/** The whole story in two sentences, for the top of the page. */
export function buildSummary(series: SeriesRow[]): string {
  const known = series.filter((r) => r.revenue !== null && r.profit !== null);
  const last = known.at(-1);
  if (!last) return 'The file has no readable accounts, so there is no financial story to tell yet.';
  const worst = known.filter((r) => r.profit! < 0).sort((a, b) => a.profit! - b.profit!)[0];
  const missing = series.filter((r) => r.status === 'missing').map((r) => r.fy);
  const trouble = [
    worst && worst.fy !== last.fy ? `lost ${money(Math.abs(worst.profit!))} in ${worst.fy}` : '',
    missing.length ? `has no accounts on file for ${list(missing)}` : '',
  ].filter(Boolean);
  const end = `${last.fy} revenue was ${money(last.revenue!)}, with ${result(last.profit!)}.`;
  return trouble.length ? `The company ${list(trouble)}. ${end}` : end;
}

const point = (text: string, sources: SourceRef[] = []): Point => ({ text, sources });
const rowRefs = (rows: SeriesRow[]): SourceRef[] => rows.flatMap((r) => (r.sourceId && r.sourceAnchor ? [{ id: r.sourceId, anchor: r.sourceAnchor }] : []));

export function buildAssessment(data: Dataset, years: Year[], series: SeriesRow[]): Assessment {
  const known = series.filter((r) => r.revenue !== null && r.profit !== null);
  const [last, previous] = [known.at(-1), known.at(-2)];
  if (!last) return { facts: [point('The file has no readable accounts.')], interpretation: [], unknown: [point('Everything about the company’s financial performance.')] };

  const facts = [point(`${last.fy} revenue was ${money(last.revenue!)} with ${result(last.profit!)}, a margin of ${percent(last.margin ?? 0)}.`, rowRefs([last]))];
  const losses = known.filter((r) => r.profit! < 0);
  if (losses.length) facts.push(point(`${losses.length} of ${known.length} years with accounts show a loss: ${list(losses.map((r) => r.fy))}.`, rowRefs(losses)));
  const firstFull = known.find((_, i) => !years.find((y) => y.fy === known[i]!.fy)?.partialMonths);
  if (firstFull && firstFull.fy !== last.fy) {
    const span = fyStart(last.fy) - fyStart(firstFull.fy);
    const rate = cagr(firstFull.revenue!, last.revenue!, span);
    if (rate !== null) facts.push(point(`Revenue ${rate < 0 ? 'shrank' : 'grew'} ${percent(Math.abs(rate))} a year on average from ${firstFull.fy}, the first full year, to ${last.fy}.`, rowRefs([firstFull, last])));
  }
  const holders = data.unique.filter(isForm('Annual return')).sort((a, b) => a.financial_year.localeCompare(b.financial_year));
  const [h0, h1] = [holders[0], holders.at(-1)];
  if (h0 && h1 && h0.shareholders !== h1.shareholders) facts.push(point(`Shareholders went from ${h0.shareholders} in ${h0.financial_year} to ${h1.shareholders} in ${h1.financial_year}.`, [h0, h1].map(({ id, anchor }) => ({ id, anchor }))));

  const interpretation: Point[] = [];
  const lastLoss = losses.at(-1);
  const since = lastLoss ? known.slice(known.indexOf(lastLoss) + 1) : [];
  if (since.length >= 2) interpretation.push(point(`The ${lastLoss!.fy} loss looks like a setback the company recovered from. All ${since.length} sets of accounts since then show a profit.`, rowRefs([lastLoss!, ...since])));
  const recent = known.slice(-3);
  if (recent.length === 3 && recent.every((r) => r.growthBasis === 'year' && r.growth! > 0) && recent[0]!.growth! > recent[1]!.growth! && recent[1]!.growth! > recent[2]!.growth!)
    interpretation.push(point(`Growth is healthy but slowing: ${recent.map((r) => percent(r.growth!)).join(', then ')}. That is common as a company gets larger.`, rowRefs(recent)));
  if (recent.length === 3 && recent[0]!.margin! < recent[1]!.margin! && recent[1]!.margin! < recent[2]!.margin!)
    interpretation.push(point(`Margins are improving slowly, from ${percent(recent[0]!.margin!)} to ${percent(recent[2]!.margin!)} over three years. Profit is growing a little faster than sales.`, rowRefs(recent)));
  const corrected = series.filter((r) => r.status === 'corrected');
  if (corrected.length) interpretation.push(point(`These trends rely on our reading of the ${list(corrected.map((r) => r.fy))} unit. If that reading is wrong, they change completely.`, rowRefs(corrected)));
  if (!interpretation.length && previous) interpretation.push(point('There is not enough of a pattern in the recent accounts to draw a conclusion.'));

  const unknown = ['Cash, assets, total debt and the breakdown of costs. The accounts in this file give only revenue and profit.'];
  if (losses.length) unknown.push('Why the company made a loss in any year.');
  if (data.unique.some((f) => f.form === 'Loan registered')) unknown.push('Whether the loan is still outstanding.');
  if (data.unique.some((f) => f.form === 'Share allotment')) unknown.push('Who bought the new shares and what portion of the company they own.');
  return { facts, interpretation, unknown: unknown.map((text) => point(text)) };
}
