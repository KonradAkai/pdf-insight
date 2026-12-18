import { describe, expect, it } from 'vitest';
import { validResult } from './fixtures.ts';
import { analysisResultSchema } from './result.ts';

const accepts = (value: unknown) => analysisResultSchema.safeParse(value).success;

describe('analysisResultSchema', () => {
  it('accepts a complete result', () => {
    expect(analysisResultSchema.parse(validResult())).toEqual(validResult());
  });

  it('accepts missing information as null or an empty list', () => {
    const result = validResult();
    result.document.title = null;
    result.document.date = null;
    result.entities = { organizations: [], people: [] };
    result.amounts = [];
    result.dates = [];
    result.keywords = [];
    result.warnings = [];
    expect(accepts(result)).toBe(true);
  });

  it.each([
    'document',
    'summary',
    'keyPoints',
    'entities',
    'amounts',
    'dates',
    'keywords',
    'warnings',
    'meta',
  ])('rejects a result without "%s"', (field) => {
    const result: Record<string, unknown> = { ...validResult() };
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- the test removes one field at a time
    delete result[field];
    expect(accepts(result)).toBe(false);
  });

  it.each(['2026-02-30', '2025-02-29', '2026-13-01', '12.03.2026', '2026-3-1', ''])(
    'rejects "%s" as a date',
    (date) => {
      const result = validResult();
      expect(accepts({ ...result, document: { ...result.document, date } })).toBe(false);
      expect(accepts({ ...result, dates: [{ date, context: 'termin' }] })).toBe(false);
    },
  );

  it('accepts 29 February in a leap year', () => {
    expect(accepts({ ...validResult(), dates: [{ date: '2028-02-29', context: 'termin' }] })).toBe(
      true,
    );
  });

  it.each(['zł', 'pln', 'PL', 'EURO', ''])('rejects "%s" as a currency', (currency) => {
    expect(
      accepts({ ...validResult(), amounts: [{ value: 10, currency, context: 'opłata' }] }),
    ).toBe(false);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, '4500'])(
    'rejects %s as an amount value',
    (value) => {
      expect(
        accepts({ ...validResult(), amounts: [{ value, currency: 'PLN', context: 'opłata' }] }),
      ).toBe(false);
    },
  );

  it('rejects an unknown document type', () => {
    const result = validResult();
    expect(accepts({ ...result, document: { ...result.document, type: 'aneks' } })).toBe(false);
  });

  it.each(['polski', 'PL', 'pl-PL'])('rejects "%s" as a language', (language) => {
    const result = validResult();
    expect(accepts({ ...result, document: { ...result.document, language } })).toBe(false);
  });

  it.each([0, 1.5, -1])('rejects %s as a page count', (pages) => {
    const result = validResult();
    expect(accepts({ ...result, document: { ...result.document, pages } })).toBe(false);
  });

  it.each([2, 8])('rejects %i key points', (count) => {
    const keyPoints = Array.from({ length: count }, (_, i) => `Punkt ${i + 1}`);
    expect(accepts({ ...validResult(), keyPoints })).toBe(false);
  });

  it('rejects a blank summary', () => {
    expect(accepts({ ...validResult(), summary: '   ' })).toBe(false);
  });
});
