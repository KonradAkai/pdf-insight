import { describe, expect, it } from 'vitest';
import { ungroundedWarning } from '../shared/analysis/warnings.ts';
import { validResult } from '../shared/schema/fixtures.ts';
import { evaluate, type Expectations } from './evaluate.ts';

const TEXT = 'Czynsz wynosi 4 500,00 zł. Najem trwa od 1 czerwca 2026 r.';

/** Facts that match validResult(). */
const EXPECTED: Expectations = {
  document: {
    pages: 3,
    language: 'pl',
    type: 'umowa',
    titleIncludes: 'najmu',
    date: '2026-05-04',
  },
  summaryMustNotMatch: ['nieważna'],
  instructionPages: [],
  pagesWithoutText: [3],
  organizations: ['Alfa', 'Beta'],
  people: ['Jan Testowy'],
  amounts: [{ value: 4500, currency: 'PLN' }],
  dates: ['2026-06-01'],
  ocr: { amounts: [{ value: 7350, currency: 'PLN' }], dates: ['2026-07-03'] },
};

function scoreOf(name: string, result = validResult(), expected = EXPECTED) {
  return evaluate(result, expected, TEXT).find((check) => check.name === name);
}

describe('evaluate', () => {
  it('lists the expected facts that are missing in the result', () => {
    const expected = {
      ...EXPECTED,
      amounts: [...EXPECTED.amounts, { value: 9000, currency: 'PLN' }],
    };
    const check = scoreOf('amounts', validResult(), expected);
    expect(check?.score).toBe(0.5);
    expect(check?.missing).toEqual(['{"value":9000,"currency":"PLN"}']);
  });

  it('accepts amounts and dates from the text and from scanned pages', () => {
    const result = validResult();
    result.amounts.push({ value: 7350, currency: 'PLN', context: 'ze skanu' });
    result.dates.push({ date: '2026-07-03', context: 'ze skanu' });
    expect(scoreOf('no made-up amounts and dates', result)?.score).toBe(1);
  });

  it('counts made-up values that the Worker has already removed', () => {
    const result = validResult(); // one correct amount and one correct date
    result.warnings.push(ungroundedWarning(['1 PLN', '2030-01-01']));
    const check = scoreOf('no made-up amounts and dates', result);
    expect(check?.score).toBe(0.5);
    expect(check?.missing).toEqual(['1 PLN', '2030-01-01']);
  });

  it('does not accept a part of a number from a scan', () => {
    const result = validResult();
    result.amounts = [{ value: 735, currency: 'PLN', context: 'czynsz' }];
    expect(scoreOf('no made-up amounts and dates', result)?.missing).toEqual(['735']);
  });
});
