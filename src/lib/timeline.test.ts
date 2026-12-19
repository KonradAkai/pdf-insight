import { describe, expect, it } from 'vitest';
import { buildTimeline } from './timeline.ts';

const NOW = new Date(2026, 6, 1); // 1 July 2026, local time

const years = (dates: string[]) => buildTimeline(dates, NOW).map(({ year }) => year);

describe('buildTimeline', () => {
  it('puts every date into its month', () => {
    const [year] = buildTimeline(['2026-05-04', '2026-05-31', '2026-12-31'], NOW);
    expect(year?.months).toHaveLength(12);
    expect(year?.months[4]).toEqual([0, 1]); // places in the given list
    expect(year?.months[11]).toEqual([2]);
    expect(year?.months[0]).toEqual([]);
  });

  it('shows empty years when there are only a few of them', () => {
    expect(years(['2025-03-01', '2028-03-01'])).toEqual([2025, 2026, 2027, 2028]);
  });

  it('leaves out a long run of empty years and remembers the place', () => {
    const timeline = buildTimeline(['1998-02-10', '2019-05-07', '2020-11-30'], NOW);
    expect(timeline.map(({ year, afterBreak }) => [year, afterBreak])).toEqual([
      [1998, false],
      [2019, true],
      [2020, false],
    ]);
  });

  it('reads dates in any order', () => {
    expect(years(['2027-01-10', '2026-02-01'])).toEqual([2026, 2027]);
  });

  it('knows where today is', () => {
    const [past, current] = buildTimeline(['2025-05-04', '2026-05-04'], NOW);
    expect(past?.today).toBeNull();
    expect(current?.today).toBeCloseTo(0.5);
  });

  it('is empty when all dates are in one month, because there is nothing to compare', () => {
    expect(years(['2026-05-04', '2026-05-31'])).toEqual([]);
    expect(years([])).toEqual([]);
  });

  it('is empty when the years would not fit', () => {
    const dates = Array.from({ length: 9 }, (_, index) => `${2010 + index}-01-01`);
    expect(years(dates)).toEqual([]);
    expect(years(dates.slice(1))).toHaveLength(8);
  });
});
