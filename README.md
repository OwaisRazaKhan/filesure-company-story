# Company story: Tarangini Packaging

One company's annual filings, turned into a story you can follow in a minute. Built for the FileSure hiring assignment. The company and every figure are fictional.

**Live site:** https://filesure-company-story-gules.vercel.app

## What it shows

- **Story:** choose a year to see revenue, profit, margin and what was filed.
- **Compare:** every year side by side, with a switch between corrected and as-filed figures.
- **Problems:** 11 findings, each with what was filed, what the page uses, how it was found and what remains unknown.
- **People and funding:** directors, shares and loan filings, in date order.
- **Assessment:** facts, interpretation and unknowns kept apart.
- **Filing explorer:** all 19 source records, grouped and filtered by category. Each has a readable summary, its values as filed, the findings that rely on it, and the original JSON.

## Run it

Needs Node 20.9 or later.

```
npm install
npm run dev
```

`npm test` runs the tests, `npm run typecheck` checks types and `npm run build` makes the production build.

## How it works

```
data/filings.json          the source file, never edited
  lib/validation/schema    checks every record; unreadable ones are set aside and reported
  lib/data/normalise       one date format, one unit (lakh), duplicates removed
  lib/data/years           one entry per year, gaps kept, revisions chosen, units checked
  lib/analytics/metrics    growth, margin, average yearly growth
  lib/analytics/anomalies  one small rule per kind of problem
  lib/analytics/story      sentences, summary and assessment
  lib/data/records         a readable view of each record, linked to its findings
  lib/analyse              joins the steps: raw JSON in, page data out
components/                display only, no calculations on raw data
```

The analysis runs once at build time and the page ships as static HTML. There is no database, login, API or secret.

## Decisions

- **Missing is never zero.** 2020-21 has no accounts, so it is a gap in every chart. Growth across it is labelled "over 2 years".
- **A unit is corrected only on strong evidence.** The year must differ from both neighbours by more than 10 times in the same direction, and exactly one other unit must bring it within 3 times of both. The first and last years are never corrected, because they have one neighbour.
- **Corrections stay visible.** The original figure is one click away and the source record is unchanged.
- **Only supported measures.** The file has no assets, liabilities, equity, cash flow or cost breakdown, so the page says so and shows none.
- **CSS instead of an animation library.** The page has one short fade, which is off for people who prefer reduced motion.

## Limits

The checks cover the kinds of problem listed in [docs/data-problems.md](docs/data-problems.md). They cannot find an error that looks plausible, such as a revenue figure that is wrong by 5%.

## Built with

Next.js, TypeScript, Tailwind CSS, Recharts, Zod, Lucide and Vitest. Built with AI help; [docs/ai-mistakes.md](docs/ai-mistakes.md) records mistakes the AI made and how they were caught. The four early design options are in [design/directions.html](design/directions.html).
