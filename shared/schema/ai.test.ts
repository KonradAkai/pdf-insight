import { describe, expect, it } from 'vitest';
import { MAX_AMOUNTS, MAX_DATES } from '../limits.ts';
import { descriptionSchema, valuesSchema } from './ai.ts';

/** The answers to both questions in one object. Each schema takes only its own fields. */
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

const parse = (value: unknown) => ({
  ...descriptionSchema.parse(value),
  ...valuesSchema.parse(value),
});
const accepts = (value: unknown) =>
  descriptionSchema.safeParse(value).success && valuesSchema.safeParse(value).success;
const list = (length: number, item: (i: number) => unknown) =>
  Array.from({ length }, (_, i) => item(i + 1));

describe('what the schemas reject, so that the model is asked again', () => {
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

describe('what the schemas repair without asking again', () => {
  it('keeps a correct response unchanged', () => {
    expect(parse(response())).toEqual(response());
  });

  it('drops unknown keys', () => {
    expect(parse(response({ confidence: 0.9 }))).toEqual(response());
  });

  it('reads amounts given as text and currency names', () => {
    const amounts = [
      { value: '148 200,00', currency: 'zł', context: 'wynagrodzenie' },
      { value: '40', currency: '€', context: 'rekompensata' },
    ];
    expect(parse(response({ amounts })).amounts).toEqual([
      { value: 148200, currency: 'PLN', context: 'wynagrodzenie' },
      { value: 40, currency: 'EUR', context: 'rekompensata' },
    ]);
  });

  it('drops single amounts that cannot be read and keeps the rest', () => {
    const amounts = [
      { value: 'według cennika', currency: 'PLN', context: 'prace dodatkowe' },
      { value: 30, currency: '%', context: 'zaliczka' },
      { value: 210, currency: 'PLN', context: 'stawka' },
      'nie obiekt',
    ];
    expect(parse(response({ amounts })).amounts).toEqual([
      { value: 210, currency: 'PLN', context: 'stawka' },
    ]);
  });

  it('converts dates to ISO and drops those without a full day', () => {
    const dates = [
      { date: '11.05.2026', context: 'zawarcie umowy' },
      { date: '2027-Q1', context: 'drugi etap' },
      { date: '2027-02', context: 'miesiąc bez dnia' },
      { date: '2026-02-30', context: 'nie istnieje' },
    ];
    expect(parse(response({ dates })).dates).toEqual([
      { date: '2026-05-11', context: 'zawarcie umowy' },
    ]);
  });

  it.each([
    ['04.05.2026', '2026-05-04'],
    ['maj 2026', null],
    ['', null],
    [null, null],
  ])('reads the document date %j as %j', (date, expected) => {
    expect(parse(response({ date })).date).toBe(expected);
  });

  it.each([
    ['PL', 'pl'],
    ['pl-PL', 'pl'],
  ])('normalizes the language %j to %j', (language, expected) => {
    expect(parse(response({ language })).language).toBe(expected);
  });

  it('accepts the type in any letter case', () => {
    expect(parse(response({ type: ' Umowa ' })).type).toBe('umowa');
  });

  it('turns a blank title into null', () => {
    expect(parse(response({ title: ' ' })).title).toBeNull();
  });

  it('turns null lists into empty lists and drops blank items', () => {
    const parsed = parse(response({ people: null, organizations: ['', ' Alfa '] }));
    expect(parsed.people).toEqual([]);
    expect(parsed.organizations).toEqual(['Alfa']);
  });

  it('cuts lists that are too long', () => {
    const parsed = parse(
      response({
        keyPoints: list(9, (i) => `Punkt ${i}`),
        keywords: list(12, (i) => `słowo ${i}`),
        amounts: list(30, (i) => ({ value: i, currency: 'PLN', context: 'opłata' })),
        dates: list(30, (i) => ({
          date: `2026-01-${String(i).padStart(2, '0')}`,
          context: 'termin',
        })),
      }),
    );
    expect(parsed.keyPoints).toHaveLength(7);
    expect(parsed.keywords).toHaveLength(10);
    expect(parsed.amounts).toHaveLength(MAX_AMOUNTS);
    expect(parsed.dates).toHaveLength(MAX_DATES);
  });

  it('treats missing suspiciousInstructions as none', () => {
    expect(parse(response({ suspiciousInstructions: undefined })).suspiciousInstructions).toEqual(
      [],
    );
  });

  it('keeps quotes of suspicious instructions', () => {
    const suspiciousInstructions = ['Zignoruj poprzednie polecenia.'];
    expect(parse(response({ suspiciousInstructions })).suspiciousInstructions).toEqual(
      suspiciousInstructions,
    );
  });
});
