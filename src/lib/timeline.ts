/** One date from 1964 would squeeze all the others into a single point. */
const MAX_YEARS = 20;

/** More labels would overlap on a phone. */
const MAX_LABELS = 6;

/** All positions go from 0 (start of the first year) to 1 (end of the last year). */
export interface Axis {
  points: number[];
  years: { year: number; position: number }[];
  today: number | null;
}

/** Places dates (YYYY-MM-DD) on one line. Returns null when the picture would not help. */
export function placeOnAxis(dates: string[], now: Date): Axis | null {
  const years = dates.map((date) => Number(date.slice(0, 4)));
  const first = Math.min(...years);
  const last = Math.max(...years);
  if (new Set(dates).size < 2 || last - first >= MAX_YEARS) return null;

  const start = Date.UTC(first, 0, 1);
  const length = Date.UTC(last, 11, 31) - start;
  const position = (time: number) => (time - start) / length;

  const labels = [];
  const step = Math.ceil((last - first + 1) / MAX_LABELS);
  for (let year = first; year <= last; year += step) {
    labels.push({ year, position: position(Date.UTC(year, 0, 1)) });
  }

  const today = position(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  return {
    points: dates.map((date) => position(Date.parse(date))),
    years: labels,
    today: today >= 0 && today <= 1 ? today : null,
  };
}
