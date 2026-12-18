/** Reads full calendar dates written in Polish, English or ISO format. */

const MONTHS_PL = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
];

const MONTHS_EN = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const NUMERIC = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/; // day first, as in Poland
const DAY_MONTH_YEAR = /^(\d{1,2})(?:st|nd|rd|th)? (\p{L}+) (\d{4})$/u;
const MONTH_DAY_YEAR = /^(\p{L}+) (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})$/u;

/** Returns YYYY-MM-DD, or null when the text is not exactly one full date. */
export function parseDate(input: string): string | null {
  const text = input
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/^\p{L}+, /u, '') // "wtorek, 24 lutego 2026"
    .replace(/ (?:r\.?|roku)$/, ''); // "12.03.2026 r."

  let match = ISO.exec(text);
  if (match) return toIsoDate(Number(match[1]), Number(match[2]), Number(match[3]));

  match = NUMERIC.exec(text);
  if (match) return toIsoDate(Number(match[3]), Number(match[2]), Number(match[1]));

  match = DAY_MONTH_YEAR.exec(text);
  if (match) return toIsoDate(Number(match[3]), monthNumber(match[2]), Number(match[1]));

  match = MONTH_DAY_YEAR.exec(text);
  if (match) return toIsoDate(Number(match[3]), monthNumber(match[1]), Number(match[2]));

  return null;
}

/** 1-12, or 0 when the word is not a month name. */
export function monthNumber(word = ''): number {
  return Math.max(MONTHS_PL.indexOf(word), MONTHS_EN.indexOf(word)) + 1;
}

/** Builds the date and checks that it exists: 30 February would roll over to March. */
export function toIsoDate(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  const exists = date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return exists ? date.toISOString().slice(0, 10) : null;
}
