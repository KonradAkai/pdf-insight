import { describe, expect, it } from 'vitest';
import { groupAmounts } from './amounts.ts';

const amount = (value: number, currency: string, context = 'opis') => ({
  value,
  currency,
  context,
});

describe('groupAmounts', () => {
  it('starts with the largest amount and measures the others against it', () => {
    const [group] = groupAmounts([amount(250, 'PLN'), amount(1000, 'PLN'), amount(500, 'PLN')]);

    expect(group?.items.map(({ value, share }) => [value, share])).toEqual([
      [1000, 1],
      [500, 0.5],
      [250, 0.25],
    ]);
  });

  it('never compares amounts in different currencies', () => {
    const groups = groupAmounts([amount(10, 'EUR'), amount(4000, 'PLN'), amount(5, 'EUR')]);

    expect(
      groups.map(({ currency, items }) => [currency, items.map(({ share }) => share)]),
    ).toEqual([
      ['EUR', [1, 0.5]],
      ['PLN', [1]],
    ]);
  });

  it('compares negative amounts by their size', () => {
    const [group] = groupAmounts([amount(50, 'PLN'), amount(-200, 'PLN')]);

    expect(group?.items.map(({ value, share }) => [value, share])).toEqual([
      [-200, 1],
      [50, 0.25],
    ]);
  });

  it('gives empty bars when every amount is zero', () => {
    const [group] = groupAmounts([amount(0, 'PLN')]);

    expect(group?.items[0]?.share).toBe(0);
  });

  it('keeps the order of the document for equal amounts', () => {
    const [group] = groupAmounts([amount(7, 'PLN', 'pierwsza'), amount(7, 'PLN', 'druga')]);

    expect(group?.items.map(({ context }) => context)).toEqual(['pierwsza', 'druga']);
  });

  it('returns no groups for a document without amounts', () => {
    expect(groupAmounts([])).toEqual([]);
  });
});
