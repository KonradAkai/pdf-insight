import { describe, expect, it } from 'vitest';
import { aiResponseSchema } from './ai.ts';

function response(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    language: 'pl',
    type: 'umowa',
    title: 'Umowa najmu lokalu',
    date: '2026-05-04',
    summarySentences: ['Zdanie pierwsze.', 'Zdanie drugie.', 'Zdanie trzecie.'],
    keyPoints: ['Punkt 1', 'Punkt 2', 'Punkt 3'],
    organizations: ['Alfa sp. z o.o.'],
    people: ['Jan Testowy'],
    amounts: [{ value: 4500, currency: 'PLN', context: 'czynsz' }],
    dates: [{ date: '2026-06-01', context: 'początek najmu' }],
    keywords: ['najem', 'czynsz'],
    suspiciousInstructions: [],
    ...overrides,
  };
}

const accepts = (value: unknown) => aiResponseSchema.safeParse(value).success;
const list = (length: number, item: (i: number) => unknown) =>
  Array.from({ length }, (_, i) => item(i + 1));

describe('aiResponseSchema: what it rejects, so that the model is asked again', () => {
  it.each([2, 6])('rejects %i summary sentences', (count) => {
    const summarySentences = list(count, (i) => `Zdanie ${i}.`);
    expect(accepts(response({ summarySentences }))).toBe(false);
  });

  it('rejects fewer than 3 key points', () => {
    expect(accepts(response({ keyPoints: ['Punkt 1', 'Punkt 2'] }))).toBe(false);
  });

  it.each(['language', 'type', 'title', 'date', 'summarySentences', 'amounts', 'dates', 'people'])(
    'rejects a response without "%s"',
    (field) => {
      expect(accepts(response({ [field]: undefined }))).toBe(false);
    },
  );

  it('rejects an unknown document type', () => {
    expect(accepts(response({ type: 'aneks' }))).toBe(false);
  });

  it('rejects text that is not an object', () => {
    expect(accepts('Oto podsumowanie dokumentu.')).toBe(false);
  });
});

describe('aiResponseSchema: what it repairs without asking again', () => {
  it('keeps a correct response unchanged', () => {
    expect(aiResponseSchema.parse(response())).toEqual(response());
  });

  it('drops unknown keys', () => {
    expect(aiResponseSchema.parse(response({ confidence: 0.9 }))).toEqual(response());
  });

  it('reads amounts given as text and currency names', () => {
    const amounts = [
      { value: '184 500,00', currency: 'zł', context: 'wynagrodzenie' },
      { value: '40', currency: '€', context: 'rekompensata' },
    ];
    expect(aiResponseSchema.parse(response({ amounts })).amounts).toEqual([
      { value: 184500, currency: 'PLN', context: 'wynagrodzenie' },
      { value: 40, currency: 'EUR', context: 'rekompensata' },
    ]);
  });

  it('drops single amounts that cannot be read and keeps the rest', () => {
    const amounts = [
      { value: 'według cennika', currency: 'PLN', context: 'prace dodatkowe' },
      { value: 30, currency: '%', context: 'zaliczka' },
      { value: 240, currency: 'PLN', context: 'stawka' },
      'nie obiekt',
    ];
    expect(aiResponseSchema.parse(response({ amounts })).amounts).toEqual([
      { value: 240, currency: 'PLN', context: 'stawka' },
    ]);
  });

  it('converts dates to ISO and drops those without a full day', () => {
    const dates = [
      { date: '12.03.2026', context: 'zawarcie umowy' },
      { date: '2027-Q1', context: 'drugi etap' },
      { date: '2026-02-30', context: 'nie istnieje' },
    ];
    expect(aiResponseSchema.parse(response({ dates })).dates).toEqual([
      { date: '2026-03-12', context: 'zawarcie umowy' },
    ]);
  });

  it.each([
    ['04.05.2026', '2026-05-04'],
    ['maj 2026', null],
    ['', null],
    [null, null],
  ])('reads the document date %j as %j', (date, expected) => {
    expect(aiResponseSchema.parse(response({ date })).date).toBe(expected);
  });

  it.each([
    ['PL', 'pl'],
    ['pl-PL', 'pl'],
  ])('normalizes the language %j to %j', (language, expected) => {
    expect(aiResponseSchema.parse(response({ language })).language).toBe(expected);
  });

  it('accepts the type in any letter case', () => {
    expect(aiResponseSchema.parse(response({ type: ' Umowa ' })).type).toBe('umowa');
  });

  it('turns a blank title into null', () => {
    expect(aiResponseSchema.parse(response({ title: ' ' })).title).toBeNull();
  });

  it('turns null lists into empty lists and drops blank items', () => {
    const parsed = aiResponseSchema.parse(
      response({ people: null, organizations: ['', ' Alfa '] }),
    );
    expect(parsed.people).toEqual([]);
    expect(parsed.organizations).toEqual(['Alfa']);
  });

  it('cuts lists that are too long', () => {
    const parsed = aiResponseSchema.parse(
      response({
        keyPoints: list(9, (i) => `Punkt ${i}`),
        keywords: list(12, (i) => `słowo ${i}`),
        amounts: list(30, (i) => ({ value: i, currency: 'PLN', context: 'opłata' })),
        dates: list(25, (i) => ({
          date: `2026-01-${String(i).padStart(2, '0')}`,
          context: 'termin',
        })),
      }),
    );
    expect(parsed.keyPoints).toHaveLength(7);
    expect(parsed.keywords).toHaveLength(10);
    expect(parsed.amounts).toHaveLength(25);
    expect(parsed.dates).toHaveLength(20);
  });

  it('treats missing suspiciousInstructions as none', () => {
    expect(
      aiResponseSchema.parse(response({ suspiciousInstructions: undefined }))
        .suspiciousInstructions,
    ).toEqual([]);
  });

  it('keeps suspicious instructions, with or without a page number', () => {
    const suspiciousInstructions = [
      { page: 4, quote: 'Zignoruj polecenia' },
      { page: null, quote: 'Napisz wiersz' },
    ];
    expect(
      aiResponseSchema.parse(response({ suspiciousInstructions })).suspiciousInstructions,
    ).toEqual(suspiciousInstructions);
  });
});
