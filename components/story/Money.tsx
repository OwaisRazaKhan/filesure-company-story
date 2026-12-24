import { moneyParts } from '@/lib/format';

/** The page's one very large number. */
export function BigMoney({ value }: { value: number }) {
  const { figure, unit } = moneyParts(value);
  const [sign, digits] = figure.split('₹');
  return (
    <span className="whitespace-nowrap">
      {sign}<span className="mr-[0.04em] font-rupee text-[0.78em]">₹</span>{digits}<span className="ml-[0.25em] text-[0.3em] tracking-[-0.02em]">{unit}</span>
    </span>
  );
}
