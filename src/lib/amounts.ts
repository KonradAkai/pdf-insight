import type { AnalysisResult } from '../../shared/schema/result.ts';

type Amount = AnalysisResult['amounts'][number];

export interface AmountGroup {
  currency: string;
  /** share: how long the bar of an amount is, 1 for the largest amount in the group. */
  items: (Amount & { share: number })[];
}

/** One group per currency, because 100 EUR and 100 PLN cannot share a scale. Largest first. */
export function groupAmounts(amounts: Amount[]): AmountGroup[] {
  const currencies = [...new Set(amounts.map(({ currency }) => currency))];

  return currencies.map((currency) => {
    const items = amounts
      .filter((amount) => amount.currency === currency)
      .sort((first, second) => Math.abs(second.value) - Math.abs(first.value));
    const largest = Math.abs(items[0]?.value ?? 0);
    const share = (value: number) => (largest === 0 ? 0 : Math.abs(value) / largest);
    return { currency, items: items.map((item) => ({ ...item, share: share(item.value) })) };
  });
}
