import type { Anomaly, Dataset, Filing, SeriesRow, Severity, SourceRef, Year } from '@/types';
import { exact, list, longDate, money, percent } from '@/lib/format';
import { daysBetween, toLakh } from '@/lib/data/normalise';
import { fyEndDate, fyOfDate, isForm } from '@/lib/data/years';
import { change, margin } from './metrics';

export type Context = { data: Dataset; years: Year[]; series: SeriesRow[] };
type Rule = (c: Context) => Anomaly[];

const ref = (f: Filing): SourceRef => ({ id: f.id, anchor: f.anchor });
const inrToLakh = (n: number) => toLakh(n, 'rupees');
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const article = (n: number) => (n < 0 ? `a loss of ${exact(Math.abs(n))}` : `a profit of ${exact(n)}`);

/** A year whose stated unit does not fit the years on either side. */
const wrongUnit: Rule = ({ years }) => {
  const known = years.filter((y) => y.asFiled);
  return known.flatMap((y, i) => {
    const [before, after] = [known[i - 1], known[i + 1]];
    if (!y.correction || !y.used || !y.asFiled || !y.source || !before?.asFiled || !after?.asFiled) return [];
    const literal = change(y.asFiled.revenue, before.asFiled.revenue)!;
    const fixed = change(y.used.revenue, before.asFiled.revenue)!;
    const m = margin(y.asFiled.profit, y.asFiled.revenue)!;
    return [{
      id: `unit-${y.fy}`,
      title: `${y.fy} looks filed in the wrong unit`,
      category: 'Data inconsistency' as const,
      severity: 'High' as const,
      years: [y.fy],
      summary: `Revenue is filed as ${y.source.revenue} ${y.correction.from}. It fits the years on either side only if it means ${y.source.revenue} ${y.correction.to}.`,
      asFiled: `Revenue ${exact(y.asFiled.revenue)}, profit ${exact(y.asFiled.profit)}. A ${percent(Math.abs(literal))} ${literal < 0 ? 'fall' : 'rise'} on ${before.fy}.`,
      used: `Revenue ${exact(y.used.revenue)}, profit ${exact(y.used.profit)}. A ${percent(Math.abs(fixed))} ${fixed < 0 ? 'fall' : 'rise'} on ${before.fy}.`,
      detected: `Each year is compared with the years before and after. This one differs from both by more than 10 times, in the same direction, and exactly one other unit brings it in line.`,
      matters: `Taken literally, the business would appear to collapse and then recover completely within a year.`,
      interpretation: `Probably the wrong unit label. ${before.fy} was ${exact(before.asFiled.revenue)} and ${after.fy} was ${exact(after.asFiled.revenue)}.`,
      unknown: `This is inferred, not confirmed. The profit margin cannot settle it, because it is ${percent(m, 2)} in either unit. The original document should be checked.`,
      sources: [y.source, before.source, after.source].filter((f) => f !== null).map(ref),
    }];
  });
};

/** A repayment filed before the matching loan was registered. */
const loanOrder: Rule = ({ data }) => {
  const loans = data.unique.filter(isForm('Loan registered'));
  return data.unique.filter(isForm('Loan repaid')).flatMap((repaid) => {
    const same = loans.filter((l) => l.lender === repaid.lender && l.amount_inr === repaid.amount_inr);
    if (same.length === 0 || same.some((l) => l.date <= repaid.date)) return [];
    const loan = same.sort((a, b) => a.date.localeCompare(b.date))[0]!;
    const days = daysBetween(repaid.date, loan.date);
    // Filing numbers mostly rise with time, so the neighbours hint at when this one was really filed.
    const byId = data.unique.filter((f) => f.id !== repaid.id).sort((a, b) => a.id.localeCompare(b.id));
    const before = byId.filter((f) => f.id < repaid.id).at(-1);
    const after = byId.find((f) => f.id > repaid.id);
    const hint = before && after && before.date > repaid.date && after.date > before.date
      ? `The repayment's date may be wrong. Its number, ${repaid.id}, falls between ${before.id} (${longDate(before.date)}) and ${after.id} (${longDate(after.date)}), which hints at a later filing. Numbers in this file are not always in date order, so this is a clue, not proof.`
      : `One of the two dates may be wrong, or the repayment may belong to an earlier loan that is not in the file.`;
    return [{
      id: `loan-${repaid.id}`,
      title: 'A loan was repaid before it was registered',
      category: 'Data inconsistency' as const,
      severity: 'High' as const,
      years: [...new Set([fyOfDate(repaid.date), fyOfDate(loan.date)])],
      summary: `Same lender and same ${money(inrToLakh(loan.amount_inr))}, but the repayment was filed ${plural(days, 'day')} before the loan was registered.`,
      asFiled: `Repaid ${longDate(repaid.date)}. Registered ${longDate(loan.date)}.`,
      used: `Neither date is changed. Both are shown, and the order is marked as unresolved.`,
      detected: `Each repayment is matched to a loan by lender and amount, and the two filing dates are compared.`,
      matters: `It decides whether the company still owed ${money(inrToLakh(loan.amount_inr))} after ${longDate(loan.date)}. Anyone judging its debt needs that answer.`,
      interpretation: hint,
      unknown: `The filings do not show which date is wrong, or whether the loan is still outstanding.`,
      sources: [ref(repaid), ref(loan)],
    }];
  });
};

const missingAccounts: Rule = ({ data, years }) =>
  years.filter((y) => y.status === 'missing').map((y) => {
    const events = data.unique.filter((f) => f.financial_year === null && fyOfDate(f.date) === y.fy);
    const directors = events.filter((f) => f.form === 'Director left' || f.form === 'Director joined');
    return {
      id: `missing-${y.fy}`,
      title: `There are no accounts for ${y.fy}`,
      category: 'Missing information',
      severity: 'High',
      years: [y.fy],
      summary: `The file has accounts before and after ${y.fy}, but none for the year itself.${directors.length ? ' A director change was filed that year.' : ''}`,
      asFiled: 'Nothing on file.',
      used: 'A visible gap. The year is never shown as zero and never estimated.',
      detected: 'Every financial year between the first and last accounts is checked for a filing.',
      matters: 'The next growth figure covers more than one year, so it cannot be compared with the others directly.',
      interpretation: 'The accounts may not have been filed, or may be missing from this file.',
      unknown: 'Revenue and profit for the year cannot be determined from the available filings.',
      sources: directors.map(ref),
    };
  });

const revisions: Rule = ({ years }) =>
  years.flatMap((y) => {
    const old = y.superseded.at(-1);
    if (!old || !y.source) return [];
    const was = { revenue: toLakh(old.revenue, old.unit), profit: toLakh(old.profit, old.unit) };
    const now = { revenue: toLakh(y.source.revenue, y.source.unit), profit: toLakh(y.source.profit, y.source.unit) };
    const move = (a: number, b: number) => (b === a ? 'did not change' : `${b > a ? 'rose' : 'fell'} by ${exact(Math.round(Math.abs(b - a) * 100) / 100)}`);
    const opposite = (now.revenue - was.revenue) * (now.profit - was.profit) < 0;
    return [{
      id: `revised-${y.fy}`,
      title: `The ${y.fy} accounts were filed twice`,
      category: 'Data inconsistency' as const,
      severity: 'Medium' as const,
      years: [y.fy],
      summary: `In the later filing revenue ${move(was.revenue, now.revenue)} and profit ${move(was.profit, now.profit)}.`,
      asFiled: `First filing, ${longDate(old.date)}: revenue ${exact(was.revenue)}, profit ${exact(was.profit)}.`,
      used: `${y.source.note ? `Marked "${y.source.note}"` : 'Later filing'}, ${longDate(y.source.date)}: revenue ${exact(now.revenue)}, profit ${exact(now.profit)}.`,
      detected: 'More than one set of accounts exists for the same year. The latest is used.',
      matters: 'Adding both would double the year. Using the first would show figures the company has replaced.',
      interpretation: opposite ? 'Revenue and profit moved in opposite directions, so the gap between them, roughly total costs, grew or shrank too.' : 'The company corrected its own figures.',
      unknown: 'The filing does not say what was revised or why.',
      sources: [ref(old), ref(y.source)],
    }];
  });

const duplicates: Rule = ({ data }) =>
  data.duplicates.map(({ kept, dropped }) => ({
    id: `duplicate-${dropped.anchor}`,
    title: `Filing ${kept.id} appears twice`,
    category: 'Data inconsistency',
    severity: 'Low',
    years: kept.financial_year ? [kept.financial_year] : [],
    summary: kept.filed === dropped.filed ? 'Two records are identical.' : `Two records are identical except that the date is written as ${kept.filed} in one and ${dropped.filed} in the other.`,
    asFiled: 'Two records.',
    used: 'Counted once. Both stay visible in the filings list.',
    detected: 'Records with the same number are compared field by field, after dates are put in one format.',
    matters: 'Counting both would double the year or make it look revised.',
    interpretation: 'The same filing was recorded twice.',
    unknown: 'Nothing is lost by dropping the copy.',
    sources: [ref(kept), ref(dropped)],
  }));

const conflicts: Rule = ({ data }) =>
  data.conflicts.map(({ a, b }) => ({
    id: `conflict-${b.anchor}`,
    title: `Two different filings share the number ${a.id}`,
    category: 'Data inconsistency',
    severity: 'High',
    years: [...new Set([a.financial_year, b.financial_year].filter((y) => y !== null))],
    summary: 'The number is the same but the contents differ.',
    asFiled: `${a.form}, ${longDate(a.date)}. ${b.form}, ${longDate(b.date)}.`,
    used: 'Both are kept as separate filings.',
    detected: 'Records with the same number are compared field by field.',
    matters: 'A filing number should point to one document.',
    interpretation: 'One of the numbers is probably wrong.',
    unknown: 'The file does not show which one.',
    sources: [ref(a), ref(b)],
  }));

const mixedUnits: Rule = ({ data }) => {
  const accounts = data.unique.filter(isForm('Accounts'));
  const units = [...new Set(accounts.map((a) => a.unit))];
  if (units.length < 2) return [];
  return [{
    id: 'mixed-units',
    title: `Accounts are filed in ${units.length} different units`,
    category: 'Data inconsistency',
    severity: 'Medium',
    years: [],
    summary: `The accounts use ${list(units)}. The raw numbers cannot be compared with each other.`,
    asFiled: accounts.filter((a) => a.unit !== 'lakhs').map((a) => `${a.financial_year}: ${a.revenue.toLocaleString('en-IN')} ${a.unit}`).join('. ') + '. The rest are in lakhs.',
    used: 'Everything is converted to lakh. 1 lakh is 1,00,000 rupees and 1 crore is 100 lakh.',
    detected: 'The unit on each set of accounts is read and compared.',
    matters: 'Charting the raw numbers would make a small year look thousands of times larger than a big one.',
    interpretation: 'Companies may choose their unit, so this alone is not an error.',
    unknown: 'A unit can be checked only against neighbouring years, not against the original document.',
    sources: accounts.filter((a) => a.unit !== 'lakhs').map(ref),
  }];
};

const mixedDates: Rule = ({ data }) => {
  const odd = data.filings.filter((f) => f.dateFormat === 'day-first');
  if (odd.length === 0 || odd.length === data.filings.length) return [];
  return [{
    id: 'mixed-dates',
    title: 'Dates are written in two formats',
    category: 'Data inconsistency',
    severity: 'Low',
    years: [],
    summary: `${plural(odd.length, 'record')} ${odd.length === 1 ? 'uses' : 'use'} day/month/year. The rest use year-month-day.`,
    asFiled: odd.map((f) => `${f.id}: ${f.filed}`).join('. '),
    used: odd.map((f) => `${f.id}: ${longDate(f.date)}`).join('. '),
    detected: 'Each date is matched against the two known formats. Impossible dates are rejected.',
    matters: 'Sorting mixed formats as text puts filings in the wrong order.',
    interpretation: 'Slashed dates are read day first, as is usual in India.',
    unknown: odd.some((f) => Number(f.filed.slice(0, 2)) <= 12) ? 'Some of these dates could also be read month first.' : 'Nothing. These dates cannot be read any other way.',
    sources: odd.map(ref),
  }];
};

const missingReturns: Rule = ({ data, years }) => {
  const returns = data.unique.filter(isForm('Annual return'));
  const have = new Set(returns.map((r) => r.financial_year));
  const missing = years.filter((y) => !have.has(y.fy)).map((y) => y.fy);
  if (returns.length === 0 || missing.length === 0) return [];
  const last = years.at(-1)!.fy;
  return [{
    id: 'missing-returns',
    title: `Annual returns are missing for ${plural(missing.length, 'year')}`,
    category: 'Missing information',
    severity: 'Medium',
    years: missing,
    summary: `Only ${plural(returns.length, 'annual return')} ${returns.length === 1 ? 'is' : 'are'} on file, for ${list([...have])}.`,
    asFiled: `None for ${list(missing)}.`,
    used: 'Shareholder numbers are shown only for the years that have a return.',
    detected: 'Every year in the accounts is checked for a matching annual return.',
    matters: 'Annual returns are the only filings here that give the number of shareholders.',
    interpretation: missing.includes(last) ? `The ${last} return may simply not have been due when this file was made. The older gaps are harder to explain.` : 'They may not have been filed, or may be missing from this file.',
    unknown: 'When the number of shareholders changed, and who they are.',
    sources: returns.map(ref),
  }];
};

/** Accounts filed at least 30 days slower than this company's own median. Revisions are left out. */
const lateAccounts: Rule = ({ years }) => {
  const first = years.flatMap((y) => {
    const f = y.superseded[0] ?? y.source;
    return f ? [{ y, f, days: daysBetween(fyEndDate(y.fy), f.date) }] : [];
  });
  if (first.length < 3) return [];
  const median = first.map((d) => d.days).sort((a, b) => a - b)[Math.floor(first.length / 2)]!;
  return first.filter((d) => d.days >= median + 30).map(({ y, f, days }) => ({
    id: `late-${y.fy}`,
    title: `The ${y.fy} accounts came in later than usual`,
    category: 'Unusual movement',
    severity: 'Low',
    years: [y.fy],
    summary: `They were filed ${days} days after the year ended. This company usually takes about ${median}.`,
    asFiled: `Filed ${longDate(f.date)}.`,
    used: 'The figures are used as filed.',
    detected: `Days from year end to first filing are compared with the company's own median of ${median}.`,
    matters: 'A delay can be a sign of difficulty, or of nothing at all.',
    interpretation: y.asFiled && y.asFiled.profit < 0 ? 'The same accounts report a loss. The timing may be a coincidence.' : 'A one-off delay.',
    unknown: 'The filings give no reason, and do not show whether a later deadline applied.',
    sources: [ref(f)],
  }));
};

const lossYears: Rule = ({ series, years }) =>
  series.flatMap((row, i) => {
    const before = series.slice(0, i).reverse().find((r) => r.profit !== null);
    const source = years[i]?.source;
    if (row.profit === null || row.revenue === null || row.margin === null || row.profit >= 0 || !before || before.profit === null || before.profit <= 0 || before.revenue === null || !source) return [];
    const costRise = row.revenue - row.profit - (before.revenue - before.profit);
    const fell = row.growth !== null && row.growth < 0;
    return [{
      id: `loss-${row.fy}`,
      title: `Profit turned into a loss in ${row.fy}`,
      category: 'Unusual movement' as const,
      severity: 'Medium' as const,
      years: [row.fy],
      summary: `The company went from ${article(before.profit)} to ${article(row.profit)}.${row.growth !== null ? ` Revenue ${fell ? 'fell' : 'rose'} ${percent(Math.abs(row.growth))}.` : ''}`,
      asFiled: `Revenue ${exact(row.revenue)}, ${article(row.profit)}. Margin ${percent(row.margin)}.`,
      used: 'The same figures. Nothing here suggests they are wrong.',
      detected: 'Profit is compared with the previous accounts, and a change from profit to loss is flagged.',
      matters: 'It shows how quickly the business could move from profit to loss.',
      interpretation: fell && costRise > 0 ? `The gap between revenue and profit, roughly total costs, grew by ${exact(Math.round(costRise * 100) / 100)} while revenue fell. That points to higher costs as well as lower sales.` : 'A genuine business movement as far as the filings show.',
      unknown: 'The accounts do not break down costs, so the cause cannot be determined from the available filings.',
      sources: [ref(source)],
    }];
  });

const partialFirstYear: Rule = ({ years, series }) =>
  years.flatMap((y, i) => {
    const next = series[i + 1];
    if (!y.partialMonths || !y.source) return [];
    return [{
      id: `partial-${y.fy}`,
      title: `The first year is only about ${y.partialMonths} months long`,
      category: 'Normal variation' as const,
      severity: 'Low' as const,
      years: [y.fy],
      summary: `Incorporation was filed part-way through ${y.fy}, so its accounts cover less than a full year.`,
      asFiled: next?.growthBasis === 'partial' && next.growth !== null ? `Growth into ${next.fy} works out at ${percent(next.growth)}.` : 'A short first year.',
      used: 'That growth figure is labelled "part-year base" and left out of any average.',
      detected: 'The incorporation filing date is compared with the start of the financial year.',
      matters: 'Comparing a part year with a full one overstates growth.',
      interpretation: 'Normal for a new company.',
      unknown: 'The date the company actually began trading.',
      sources: [ref(y.source)],
    }];
  });

const unreadable: Rule = ({ data }) =>
  data.rejected.length === 0 ? [] : [{
    id: 'unreadable',
    title: `${plural(data.rejected.length, 'record')} could not be read`,
    category: 'Data inconsistency',
    severity: 'High',
    years: [],
    summary: 'Some records are missing required values or contain values that are not valid.',
    asFiled: data.rejected.map((r) => `Record ${r.index + 1}: ${r.reason}`).join('. '),
    used: 'Left out of every figure.',
    detected: 'Each record is checked against the fields its form must have.',
    matters: 'A year may look missing because its record was unreadable.',
    interpretation: 'The records need correcting at the source.',
    unknown: 'What the correct values are.',
    sources: data.rejected.map((r) => ({ id: `Record ${r.index + 1}`, anchor: `record-${r.index + 1}` })),
  }];

const RULES: Rule[] = [wrongUnit, loanOrder, missingAccounts, conflicts, unreadable, lossYears, revisions, mixedUnits, missingReturns, lateAccounts, duplicates, mixedDates, partialFirstYear];
const RANK: Record<Severity, number> = { High: 0, Medium: 1, Low: 2 };

/** Runs every rule. Sorting is stable, so rule order breaks ties within a severity. */
export const detectAnomalies = (context: Context): Anomaly[] =>
  RULES.flatMap((rule) => rule(context)).sort((a, b) => RANK[a.severity] - RANK[b.severity]);

