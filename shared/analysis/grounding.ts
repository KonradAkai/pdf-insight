import type { AiResponse } from '../schema/ai.ts';
import { monthNumber, toIsoDate } from '../text/dates.ts';
import { normalizeCurrency, parseAmount } from '../text/numbers.ts';

/** "1 234 567 890,00 zł" has five words. */
const MAX_AMOUNT_WORDS = 5;
/** What can follow in the same amount: three more digits, a word like "mln" or a currency. */
const AMOUNT_PART = /^(?:\d{3}(?:[.,]\d+)?|\D+)$/;
/** "3 kwietnia do 5 maja 2026": the year may stand up to five words after the day. */
const MAX_WORDS_TO_YEAR = 5;
/** Smaller whole numbers are in every document: paragraphs, pages, quantities. */
const MIN_PLAIN_AMOUNT = 100;

/**
 * Dates, numbers with their separators, names like "Q4", words and currency signs. Punctuation and
 * missing spaces do not matter: "95 zł/h", "11.05.2026r.", "$1.2M", "Gdynia,04.05.2026".
 */
const WORD = /\d{4}-\d{2}-\d{2}|\d{1,2}-\d{1,2}-\d{2,4}|\d+(?:[.,/]\d+)*%?|\p{L}\d+|\p{L}+|[$€£]/gu;
/** "10-20 zł" or "10 – 20 zł", but not "etap 1 – 500 zł" or the date "2026-05-04 r." */
const RANGE = /(?<=\d)(?<!-\d+)(?:[-–—]|(?<=\d\d) [-–—] )(?=[\d., ]*\d ?(\p{L}+|[$€£]))/gu;

const DAY = /^\d{1,2}$/;
const YEAR = /^(?:19|20)\d{2}$/;
const DAY_MONTH = /^(\d{1,2})\.(\d{2})$/; // not "Wersja 1.3"
const NUMERIC_DATE = /^(\d{1,2})([./-])(\d{1,2})\2(\d{4}|\d{2})$/;
const YEAR_FIRST_DATE = /^(\d{4})[./-](\d{2})[./-](\d{2})$/;

export interface TextIndex {
  hasAmount(value: number): boolean;
  /** Takes a date as YYYY-MM-DD. */
  hasDate(date: string): boolean;
}

/** Drops amounts and dates that the document does not contain and lists what was dropped. */
export function keepGrounded(
  answer: AiResponse,
  text: string,
): { answer: AiResponse; removed: string[] } {
  const index = indexText(text);
  const amounts = answer.amounts.filter(({ value }) => index.hasAmount(value));
  const dates = answer.dates.filter(({ date }) => index.hasDate(date));
  const date = answer.date !== null && index.hasDate(answer.date) ? answer.date : null;

  const removed = [
    ...answer.amounts
      .filter((amount) => !amounts.includes(amount))
      .map(({ value, currency }) => `${value} ${currency}`),
    ...answer.dates.filter((event) => !dates.includes(event)).map((event) => event.date),
    ...(answer.date !== date && answer.date !== null ? [answer.date] : []),
  ];
  return { answer: { ...answer, amounts, dates, date }, removed: [...new Set(removed)] };
}

/**
 * Collects all numbers and dates of the document, so we can check that the model did not make
 * a value up. Numbers are read by the same parser as the answers of the model.
 */
export function indexText(text: string): TextIndex {
  // The word after a range belongs to both numbers: "10-20 zł" -> "10 zł 20 zł".
  const amounts = collectAmounts(text.replace(RANGE, ' $1 ').match(WORD) ?? []);
  const dates = collectDates(text.match(WORD) ?? []);
  return {
    hasAmount: (value) => {
      const size = Math.abs(value);
      return amounts.money.has(size) || (size >= MIN_PLAIN_AMOUNT && amounts.plain.has(size));
    },
    hasDate: (date) => dates.exact.has(date) || dates.anyMonth.has(withoutMonth(date)),
  };
}

function collectAmounts(words: string[]) {
  const money = new Set<number>(); // written with a currency, decimals or "mln"
  const plain = new Set<number>(); // bare whole numbers, for example in a table cell

  words.forEach((word, index) => {
    if (!/^\d/.test(word)) return;
    // "6,459 zł" is six thousand in English and a price per litre in Polish, so both count.
    if (/^\d{1,3},\d{3}$/.test(word)) money.add(Number(word.replace(',', '.')));
    const currencyBefore = normalizeCurrency(words[index - 1] ?? '') !== null;
    // "148", "148 200,00", "148 200,00 zł": grow the candidate as long as it is still one amount.
    for (let length = 1; length <= MAX_AMOUNT_WORDS; length++) {
      const candidate = words.slice(index, index + length).join(' ');
      const value = parseAmount(candidate);
      if (value === null) break;
      const target = currencyBefore || /[^\d ]/.test(candidate) ? money : plain;
      target.add(Math.abs(value));
      if (!AMOUNT_PART.test(words[index + length] ?? '')) break; // saves time in tables of numbers
    }
  });
  return { money, plain };
}

function collectDates(words: string[]) {
  const exact = new Set<string | null>(); // null stands for dates that do not exist
  const anyMonth = new Set<string>();

  words.forEach((word, index) => {
    const yearFirst = YEAR_FIRST_DATE.exec(word);
    if (yearFirst) {
      exact.add(toIsoDate(Number(yearFirst[1]), Number(yearFirst[2]), Number(yearFirst[3])));
      return;
    }
    const numeric = NUMERIC_DATE.exec(word);
    if (numeric) {
      const [first, second] = [Number(numeric[1]), Number(numeric[3])];
      const year = Number(numeric[4]) + (numeric[4]?.length === 2 ? 2000 : 0);
      exact.add(toIsoDate(year, second, first));
      if (numeric[2] === '/') exact.add(toIsoDate(year, first, second)); // month first, as in the USA
      // "01.05-31.05.2026", "od 01.05 do 31.05.2026": the first date has the year of the second.
      for (const previous of words.slice(Math.max(0, index - 2), index)) {
        const start = DAY_MONTH.exec(previous);
        if (start) exact.add(toIsoDate(year, Number(start[2]), Number(start[1])));
      }
      return;
    }

    if (!DAY.test(word)) return;
    const next = words.slice(index + 1, index + 1 + MAX_WORDS_TO_YEAR);
    const yearAt = next.findIndex((candidate) => YEAR.test(candidate));
    if (yearAt === -1) return;
    const year = Number(next[yearAt]);
    const between = next.slice(0, yearAt);
    // "1 14 2,5 h czerwiec 2026" is a row of a table: only another day may stand in between.
    if (between.some((candidate) => /\d/.test(candidate) && !DAY.test(candidate))) return;

    // The month is between the day and the year or, in English, just before the day.
    const monthAfter = between.map(toMonth).find((month) => month > 0);
    const monthBefore = toMonth(words[index - 1]);
    if (monthAfter) exact.add(toIsoDate(year, monthAfter, Number(word)));
    if (monthBefore) exact.add(toIsoDate(year, monthBefore, Number(word)));
    // Something must name the month: in "2026-01, 2026-02" the numbers are months, not days.
    if (!monthAfter && !monthBefore && between.length > 0) {
      anyMonth.add(`${year}-${word.padStart(2, '0')}`);
    }
  });
  return { exact, anyMonth };
}

const toMonth = (word = '') => monthNumber(word.toLowerCase());

/**
 * "2026-05-04" -> "2026-04". Month names are known only in Polish and English. In other languages
 * we check the year and the day, because removing a correct date would be worse.
 */
const withoutMonth = (date: string) => date.slice(0, 4) + date.slice(7);
