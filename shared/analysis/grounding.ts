import type { AiResponse } from '../schema/ai.ts';
import { monthNumber, parseDate, toIsoDate } from '../text/dates.ts';
import { normalizeCurrency, parseAmount } from '../text/numbers.ts';

/** "1 234 567 890,00 zł" has five words. */
const MAX_AMOUNT_WORDS = 5;
/** "3 kwietnia do 5 maja 2026": the year may stand up to five words after the day. */
const MAX_WORDS_TO_YEAR = 5;
/** Smaller whole numbers are in every document: paragraphs, pages, quantities. */
const MIN_PLAIN_AMOUNT = 100;

const DAY = /^(\d{1,2})(?:st|nd|rd|th)?$/;
const YEAR = /^(?:19|20)\d{2}$/;
const NUMERIC_DATE = /^(\d{1,2})([./-])(\d{1,2})\2(\d{4}|\d{2})$/;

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
 * a value up. The text is read by the same parsers as the answer of the model.
 */
export function indexText(text: string): TextIndex {
  const words = splitWords(text);
  const amounts = collectAmounts(words);
  const dates = collectDates(words);
  return {
    hasAmount: (value) => {
      const size = Math.abs(value);
      return amounts.money.has(size) || (size >= MIN_PLAIN_AMOUNT && amounts.plain.has(size));
    },
    hasDate: (date) => dates.exact.has(date) || dates.anyMonth.has(withoutMonth(date)),
  };
}

/** Words without the punctuation around them. Ranges like "3–5 maja" or "3-5 maja" are split. */
function splitWords(text: string): string[] {
  const withSplitRanges = text
    .replace(/[–—]/g, ' ')
    .replace(/(?<![\d-])(\d{1,2})-(?=\d{1,2}(?![\d-]))/g, '$1 ');
  return withSplitRanges.match(/[\p{L}\d$€£](?:\S*[\p{L}\d$€£%])?/gu) ?? [];
}

function collectAmounts(words: string[]) {
  const money = new Set<number>(); // written with a currency, decimals or "mln"
  const plain = new Set<number>(); // bare whole numbers, for example in a table cell

  words.forEach((word, index) => {
    if (!/\d/.test(word)) return;
    const currencyBefore = normalizeCurrency(words[index - 1] ?? '') !== null;
    // "184", "184 500,00", "184 500,00 zł": grow the candidate as long as it is still one amount.
    for (let length = 1; length <= MAX_AMOUNT_WORDS; length++) {
      const candidate = words.slice(index, index + length).join(' ');
      const value = parseAmount(candidate);
      if (value === null) break;
      const target = currencyBefore || /[^\d ]/.test(candidate) ? money : plain;
      target.add(Math.abs(value));
    }
  });
  return { money, plain };
}

function collectDates(words: string[]) {
  const exact = new Set<string | null>(); // null stands for dates that do not exist
  const anyMonth = new Set<string>();

  words.forEach((word, index) => {
    const numeric = NUMERIC_DATE.exec(word);
    if (numeric) {
      const [first, second] = [Number(numeric[1]), Number(numeric[3])];
      const year = Number(numeric[4]) + (numeric[4]?.length === 2 ? 2000 : 0);
      exact.add(toIsoDate(year, second, first));
      if (numeric[2] === '/') exact.add(toIsoDate(year, first, second)); // month first, as in the USA
      return;
    }
    if (/^\d{4}-/.test(word)) exact.add(parseDate(word));

    const day = DAY.exec(word)?.[1];
    if (!day) return;
    const next = words.slice(index + 1, index + 1 + MAX_WORDS_TO_YEAR);
    const yearAt = next.findIndex((candidate) => YEAR.test(candidate));
    if (yearAt === -1) return;
    const year = Number(next[yearAt]);
    const between = next.slice(0, yearAt);
    // "1 12 1,5 h luty 2026" is a row of a table: only another day may stand in between.
    if (between.some((candidate) => /\d/.test(candidate) && !DAY.test(candidate))) return;

    // The month is between the day and the year or, in English, just before the day.
    const month = [...between, words[index - 1]]
      .map((candidate) => monthNumber(candidate?.toLowerCase()))
      .find((number) => number > 0);
    if (month) exact.add(toIsoDate(year, month, Number(day)));
    else anyMonth.add(withoutMonth(`${year}-00-${day.padStart(2, '0')}`));
  });
  return { exact, anyMonth };
}

/**
 * Month names are known only in Polish and English. In other languages we check the day
 * and the year, because removing a correct date would be worse than trusting the month.
 */
function withoutMonth(date: string): string {
  return date.slice(0, 4) + date.slice(7);
}
