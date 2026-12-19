import { describe, expect, it } from 'vitest';
import { placeOnAxis } from './timeline.ts';

/** Local time, like on the computer of the user. The month is written as people do, from 1. */
const day = (year: number, month: number, date: number) => new Date(year, month - 1, date, 23, 30);
const LONG_AGO = day(2000, 1, 1);

describe('placeOnAxis', () => {
  it('spreads the dates from the start of the first year to the end of the last one', () => {
    const axis = placeOnAxis(['2026-01-01', '2026-07-02', '2027-12-31'], LONG_AGO);

    expect(axis?.points.map((point) => point.toFixed(2))).toEqual(['0.00', '0.25', '1.00']);
  });

  it('marks the start of every year', () => {
    const axis = placeOnAxis(['2025-03-01', '2028-05-31'], LONG_AGO);

    expect(axis?.years.map(({ year, position }) => [year, position.toFixed(2)])).toEqual([
      [2025, '0.00'],
      [2026, '0.25'],
      [2027, '0.50'],
      [2028, '0.75'],
    ]);
  });

  it('shows today only between the first and the last year', () => {
    const dates = ['2026-01-01', '2026-12-31'];

    expect(placeOnAxis(dates, day(2026, 7, 2))?.today?.toFixed(2)).toBe('0.50');
    expect(placeOnAxis(dates, day(2025, 12, 31))?.today).toBeNull();
    expect(placeOnAxis(dates, day(2027, 1, 1))?.today).toBeNull();
  });

  it('names only some years of a long period, so the labels do not overlap', () => {
    const axis = placeOnAxis(['2010-05-01', '2022-05-01'], LONG_AGO);

    expect(axis?.years.map(({ year }) => year)).toEqual([2010, 2013, 2016, 2019, 2022]);
  });

  it('gives up when one very old date would squeeze all the others', () => {
    expect(placeOnAxis(['1964-04-23', '2026-05-04', '2026-06-01'], LONG_AGO)).toBeNull();
  });

  it('needs at least two different dates', () => {
    expect(placeOnAxis([], LONG_AGO)).toBeNull();
    expect(placeOnAxis(['2026-05-04', '2026-05-04'], LONG_AGO)).toBeNull();
  });
});
