/** One date from long ago must not squeeze all the others, so a longer empty run is left out. */
const MAX_EMPTY_YEARS = 2;

/** With more years the months would be too narrow on a phone. */
const MAX_YEARS = 8;

export interface TimelineYear {
  year: number;
  /** Some empty years before this one are left out. */
  afterBreak: boolean;
  /** For each of the 12 months: which dates belong to it, as places in the given list. */
  months: number[][];
  /** Where today is, from 0 (1 January) to 1. null in other years. */
  today: number | null;
}

/** Puts dates (YYYY-MM-DD) into years and months. Empty when a picture would not help. */
export function buildTimeline(dates: string[], now: Date): TimelineYear[] {
  if (new Set(dates.map(monthOf)).size < 2) return [];

  const timeline: TimelineYear[] = [];
  const addYear = (year: number, afterBreak: boolean) => {
    timeline.push({
      year,
      afterBreak,
      months: MONTHS.map((month) =>
        dates.flatMap((date, index) => (monthOf(date) === `${year}-${month}` ? [index] : [])),
      ),
      today: year === now.getFullYear() ? (now.getMonth() + now.getDate() / 31) / 12 : null,
    });
  };

  const usedYears = new Set(dates.map((date) => Number(date.slice(0, 4))));
  for (const year of [...usedYears].sort((first, second) => first - second)) {
    const previous = timeline.at(-1)?.year ?? year - 1;
    const afterBreak = year - previous - 1 > MAX_EMPTY_YEARS;
    for (let empty = previous + 1; empty < year && !afterBreak; empty += 1) addYear(empty, false);
    addYear(year, afterBreak);
  }
  return timeline.length > MAX_YEARS ? [] : timeline;
}

const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

const monthOf = (date: string) => date.slice(0, 7);
