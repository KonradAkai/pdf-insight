/** Reads money amounts written the Polish ("184 500,00 zł") or the English ("$184,500.00") way. */

const CURRENCY_NAMES: Record<string, string> = {
  zł: 'PLN',
  zl: 'PLN',
  złoty: 'PLN',
  złote: 'PLN',
  złotych: 'PLN',
  '€': 'EUR',
  euro: 'EUR',
  $: 'USD',
  '£': 'GBP',
};

const CURRENCY_CODES = new Set(Intl.supportedValuesOf('currency'));

/** Polish, English and German. Polish words have many endings: "milion", "miliony", "milionów". */
const MAGNITUDES: [RegExp, number][] = [
  [/^(?:k|tys|tysi[ąę]c\p{L}*|thousand|tsd)\.?$/u, 1e3],
  [/^(?:m|mln|milion\p{L}*|million|mio)\.?$/u, 1e6],
  [/^(?:bn|mld|miliard\p{L}*|billion|mrd)\.?$/u, 1e9],
];

/** An optional word, one number, up to two optional words: "4,2 mln zł", "$1,200.50", "-300 zł". */
const AMOUNT = /^(-?)([^\d\s-]*) ?(-?)(\d(?:[\d .,]*\d)?) ?([^\d\s]*) ?([^\d\s]*)$/;

/** "184 500,00", "1.234.567,89", "184,500.00": one repeated separator, then a different decimal one. */
const GROUPED_DIGITS = /^[1-9]\d{0,2}([ .,])\d{3}(?:\1\d{3})*(?:(?!\1)[.,]\d{1,2})?$/;
const PLAIN_DIGITS = /^\d+(?:[.,]\d+)?$/;

export function normalizeCurrency(input: string): string | null {
  const name = input.trim().toLowerCase();
  const code = CURRENCY_NAMES[name] ?? name.toUpperCase();
  return CURRENCY_CODES.has(code) ? code : null;
}

/** Returns the number, or null when the text is not exactly one amount. */
export function parseAmount(input: string): number | null {
  // \s also covers non-breaking spaces and line breaks, which split numbers in PDF text.
  const text = input.replace(/\s+/g, ' ').replaceAll('\u2212', '-').trim();
  const match = AMOUNT.exec(text);
  if (!match) return null;
  const [, sign, before = '', innerSign, digits = '', first = '', second = ''] = match;

  const magnitude = MAGNITUDES.find(([name]) => name.test(first.toLowerCase()))?.[1];
  const currencyAfter = magnitude === undefined ? first + second : second;
  if (before && normalizeCurrency(before) === null) return null;
  if (currencyAfter && normalizeCurrency(currencyAfter) === null) return null;

  const value = digitsToNumber(digits);
  if (value === null) return null;
  const signed = sign || innerSign ? -value : value;
  // Four decimals are enough for unit rates and remove the noise of floating point multiplication.
  return Math.round(signed * (magnitude ?? 1) * 10_000) / 10_000;
}

function digitsToNumber(digits: string): number | null {
  const separator = GROUPED_DIGITS.exec(digits)?.[1];
  if (separator) return Number(digits.replaceAll(separator, '').replace(',', '.'));
  return PLAIN_DIGITS.test(digits) ? Number(digits.replace(',', '.')) : null;
}
