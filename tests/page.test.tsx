import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { StoryPage } from '@/components/story/StoryPage';
import { analyse } from '@/lib/analyse';

const html = (input: unknown) => renderToString(<StoryPage analysis={analyse(input)} />).replaceAll('<!-- -->', '');
const real = html(JSON.parse(readFileSync('data/filings.json', 'utf8')));

describe('the page', () => {
  it('has a target for every in-page link, and no repeated ids', () => {
    const ids = [...real.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, target] of real.matchAll(/href="#([^"]+)"/g)) expect(ids).toContain(target);
  });
  it('shows the latest year first and the corrected value in the table', () => {
    expect(real).toContain('Revenue, 2024-25');
    expect(real).toContain('S1239</a><span class="text-warning"> corrected');
  });
  it('renders empty states when there are no filings', () => {
    const out = html({ company: 'Empty Ltd', filings: [] });
    expect(out).toContain('There are no accounts to compare.');
    expect(out).toContain('The checks found no problems in this file.');
    expect(out).not.toMatch(/NaN|undefined|Infinity/);
  });
  it('renders a single year and a very long name', () => {
    const name = 'Extraordinarily'.repeat(12) + ' Private Limited';
    const out = html({ company: name, filings: [{ id: 'a', form: 'Accounts', filed: '2020-10-30', financial_year: '2019-20', unit: 'lakhs', revenue: 0, profit: 0 }] });
    expect(out).toContain(name);
    expect(out).not.toMatch(/NaN|undefined|Infinity/);
  });
});
