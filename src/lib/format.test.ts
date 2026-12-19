import { describe, expect, it } from 'vitest';
import {
  breakAfterUnderscores,
  formatAmount,
  formatDate,
  formatPages,
  formatSeconds,
  formatTime,
  keepTogether,
  languageName,
} from './format.ts';

/** Intl uses non-breaking spaces. Ordinary ones are easier to read in tests. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

describe('Polish formatting', () => {
  it.each([
    [148200, 'PLN', '148 200,00 zł'],
    [2350, 'EUR', '2 350,00 €'],
    [790, 'USD', '790,00 USD'],
    [-12.5, 'PLN', '-12,50 zł'],
    [0.7345, 'PLN', '0,7345 zł'], // a price of one kilowatt hour must not be rounded
  ])('writes %d %s as "%s"', (value, currency, expected) => {
    expect(plain(formatAmount(value, currency))).toBe(expected);
  });

  it('writes dates with the name of the month', () => {
    expect(formatDate('2026-03-01')).toBe('1 marca 2026');
  });

  it('writes the time of an analysis with the day and the hour', () => {
    const analyzedAt = new Date(2026, 11, 18, 21, 5).toISOString(); // local time
    expect(formatTime(analyzedAt)).toBe('18 grudnia 2026 21:05');
  });

  it('writes the duration in seconds', () => {
    expect(formatSeconds(14_240)).toBe('14,2 s');
  });

  it.each([
    [1, '1 strona'],
    [2, '2 strony'],
    [5, '5 stron'],
    [22, '22 strony'],
    [112, '112 stron'],
  ])('declines the word for %d pages', (count, expected) => {
    expect(formatPages(count)).toBe(expected);
  });

  it.each([
    ['czynsz 13 400,00 zł netto', 'czynsz 13\u00a0400,00\u00a0zł netto'],
    ['od 1 sierpnia 2026 r. do maja', 'od 1\u00a0sierpnia 2026\u00a0r. do maja'],
    ['najem lokalu w Krakowie', 'najem lokalu w\u00a0Krakowie'],
    ['Alfa sp. z o.o. i Beta', 'Alfa sp. z\u00a0o.o. i\u00a0Beta'],
    ['nie ma tu nic', 'nie ma tu nic'],
  ])('keeps in one line what belongs together in "%s"', (text, expected) => {
    expect(keepTogether(text)).toBe(expected);
  });

  it('lets a long file name break after an underscore', () => {
    expect(breakAfterUnderscores('umowa_najmu_7.pdf')).toBe('umowa_\u200bnajmu_\u200b7.pdf');
  });

  it('names the language', () => {
    expect(languageName('pl')).toBe('polski');
    expect(languageName('en')).toBe('angielski');
  });
});
