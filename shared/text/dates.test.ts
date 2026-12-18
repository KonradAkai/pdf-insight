import { describe, expect, it } from 'vitest';
import { parseDate } from './dates.ts';

describe('parseDate', () => {
  it.each([
    ['2026-03-12', '2026-03-12'],
    ['12.03.2026', '2026-03-12'],
    ['12.03.2026 r.', '2026-03-12'],
    ['2.4.2026', '2026-04-02'],
    ['12/03/2026', '2026-03-12'], // day first, as in Poland
    ['1 kwietnia 2026 r.', '2026-04-01'],
    ['wtorek, 24 lutego 2026', '2026-02-24'],
    ['31\ngrudnia 2025 r.', '2025-12-31'], // the date wraps to the next line of the PDF
    ['2\u00a0marca 2026', '2026-03-02'],
    ['12 października 2026', '2026-10-12'],
    ['12 PAŹDZIERNIKA 2026', '2026-10-12'],
    ['March 12, 2026', '2026-03-12'],
    ['12 March 2026', '2026-03-12'],
    ['12th March 2026', '2026-03-12'],
  ])('reads %j as %s', (input, expected) => {
    expect(parseDate(input)).toBe(expected);
  });

  it.each([
    '',
    'brak',
    '2026',
    'marzec 2026',
    'I kwartał 2027',
    '30.02.2026',
    '2026-02-30',
    '32 maja 2026',
  ])('returns null for %j, which is not a full calendar date', (input) => {
    expect(parseDate(input)).toBeNull();
  });
});
