import { describe, expect, it } from 'vitest';
import { parseDate } from './dates.ts';

describe('parseDate', () => {
  it.each([
    ['2026-05-11', '2026-05-11'],
    ['11.05.2026', '2026-05-11'],
    ['11.05.2026 r.', '2026-05-11'],
    ['2.4.2026', '2026-04-02'],
    ['11/05/2026', '2026-05-11'], // day first, as in Poland
    ['1 sierpnia 2026 r.', '2026-08-01'],
    ['środa, 17 czerwca 2026', '2026-06-17'],
    ['31\ngrudnia 2025 r.', '2025-12-31'], // the date wraps to the next line of the PDF
    ['2\u00a0marca 2026', '2026-03-02'],
    ['13 października 2026', '2026-10-13'],
    ['13 PAŹDZIERNIKA 2026', '2026-10-13'],
    ['May 11, 2026', '2026-05-11'],
    ['11 May 2026', '2026-05-11'],
    ['11th May 2026', '2026-05-11'],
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
