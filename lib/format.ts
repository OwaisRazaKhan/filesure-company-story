const inr = (n: number, digits = 2) => Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: digits });
const sign = (n: number) => (n < 0 ? '−' : '');

/** 1124.6 -> "1,124.6" */
export const lakh = (n: number, digits = 2) => sign(n) + inr(n, digits);

/** Splits an amount in lakh into figure and unit: 1124.6 -> 11.25 crore, 96.4 -> 96.4 lakh. */
export function moneyParts(n: number): { figure: string; unit: 'crore' | 'lakh' } {
  return Math.abs(n) >= 100
    ? { figure: sign(n) + '₹' + inr(n / 100), unit: 'crore' }
    : { figure: sign(n) + '₹' + inr(n), unit: 'lakh' };
}
export const money = (n: number) => {
  const p = moneyParts(n);
  return `${p.figure} ${p.unit}`;
};
/** An exact amount in lakh, for evidence where rounding to crore would hide the figure. */
export const exact = (n: number) => `${sign(n)}₹${inr(n)} lakh`;

export const percent = (n: number, digits = 1) =>
  sign(n) + Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + '%';
export const signedPercent = (n: number) => (n > 0 ? '+' : '') + percent(n);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const longDate = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
export const monthYear = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** Stops a financial year such as 2016-17 from splitting across two lines. */
export const keepYears = (text: string) => text.replace(/(\d{4}-)(\d{2})\b/g, '$1\u2060$2');

export const list = (items: string[]) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
