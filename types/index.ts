import type { RawFiling } from '@/lib/validation/schema';

/** A validated filing plus what we need to trace it back to the source file. */
export type Filing = RawFiling & {
  /** Filing date as YYYY-MM-DD, whatever format the source used. */
  date: string;
  dateFormat: 'iso' | 'day-first';
  /** Position in the source array. */
  index: number;
  /** Unique page anchor. Ids repeat in the source, anchors never do. */
  anchor: string;
  /** The untouched source record. */
  raw: unknown;
};
export type FilingOf<F extends Filing['form']> = Extract<Filing, { form: F }>;

export type Rejected = { index: number; reason: string; raw: unknown };

export type Dataset = {
  company: string;
  note: string | null;
  /** Every readable record, duplicates included. */
  filings: Filing[];
  /** Readable records with exact duplicates removed. */
  unique: Filing[];
  duplicates: { kept: Filing; dropped: Filing }[];
  /** Same id, different content. Both stay in `unique`. */
  conflicts: { a: Filing; b: Filing }[];
  rejected: Rejected[];
};

/** All money is in lakh rupees. */
export type Figures = { revenue: number; profit: number };

export type YearStatus = 'filed' | 'revised' | 'corrected' | 'missing';

export type Year = {
  fy: string;
  /** Short label such as FY24, for the year ending March 2024. */
  label: string;
  status: YearStatus;
  /** Months covered when the company was incorporated part-way through the year. */
  partialMonths: number | null;
  /** The figures the site uses. */
  used: Figures | null;
  /** The figures if the stated unit is taken literally. */
  asFiled: Figures | null;
  source: FilingOf<'Accounts'> | null;
  /** Earlier accounts for the same year, replaced by `source`. */
  superseded: FilingOf<'Accounts'>[];
  correction: { from: string; to: string } | null;
};

export type GrowthBasis = 'year' | 'gap' | 'partial' | 'none';

export type SeriesRow = {
  fy: string;
  label: string;
  status: YearStatus;
  revenue: number | null;
  profit: number | null;
  margin: number | null;
  /** Percent change on the previous year that has accounts. */
  growth: number | null;
  growthYears: number;
  growthFrom: string | null;
  growthBasis: GrowthBasis;
  sourceId: string | null;
  sourceAnchor: string | null;
};

export type Category = 'Data inconsistency' | 'Missing information' | 'Unusual movement' | 'Normal variation';
export type Severity = 'High' | 'Medium' | 'Low';
export type SourceRef = { id: string; anchor: string };

export type Anomaly = {
  id: string;
  title: string;
  category: Category;
  severity: Severity;
  years: string[];
  summary: string;
  asFiled: string;
  used: string;
  detected: string;
  matters: string;
  interpretation: string;
  unknown: string;
  sources: SourceRef[];
};

export type StoryYear = SeriesRow & { text: string; events: { text: string; source: SourceRef }[] };

/** A statement and the filings behind it. */
export type Point = { text: string; sources: SourceRef[] };
export type Assessment = { facts: Point[]; interpretation: Point[]; unknown: Point[] };
