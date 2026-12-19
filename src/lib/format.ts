/** Numbers, dates and words the way they are written in Polish. */

export function formatAmount(value: number, currency: string): string {
  return new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency,
    maximumFractionDigits: 4, // unit prices such as "0,7345 zł" are not rounded
    useGrouping: 'always', // "2 350,00", by default Polish groups only from 10 000
  }).format(value);
}

/** Takes YYYY-MM-DD. UTC keeps the day from moving in other time zones. */
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(date),
  );
}

/** Takes a moment in ISO format and writes it in the time zone of the user. */
export function formatTime(moment: string): string {
  return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long', timeStyle: 'short' }).format(
    new Date(moment),
  );
}

export function formatSeconds(milliseconds: number): string {
  const seconds = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 1 });
  return `${seconds.format(milliseconds / 1000)} s`;
}

/**
 * Puts non-breaking spaces where a line must not end: after a number, so "13 400,00 zł" never
 * reads as "13", and after a one-letter word such as "w" or "i", as printed Polish texts do.
 */
export function keepTogether(text: string): string {
  return text.replace(/(\d|(?<!\S)\p{L}) /gu, '$1\u00a0');
}

/** A file name has no spaces. An invisible one after "_" lets a long name break there. */
export function breakAfterUnderscores(fileName: string): string {
  return fileName.replaceAll('_', '_\u200b');
}

const PAGE_FORMS: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'strona', few: 'strony' };

export function formatPages(count: number): string {
  const form = PAGE_FORMS[new Intl.PluralRules('pl').select(count)] ?? 'stron';
  return `${count} ${form}`;
}

export function languageName(code: string): string {
  return new Intl.DisplayNames('pl', { type: 'language' }).of(code) ?? code;
}
