import { describe, expect, it } from 'vitest';
import { valuesSchema } from '../../shared/schema/ai.ts';
import { extractJson, parseAnswer } from './parse.ts';

describe('extractJson', () => {
  it.each([
    ['plain JSON', '{"a":1}'],
    ['a markdown code fence', '```json\n{"a":1}\n```'],
    ['text around the object', 'Oto wynik:\n{"a":1}\nCzy pomóc w czymś jeszcze?'],
  ])('reads %s', (_, answer) => {
    expect(extractJson(answer)).toEqual({ a: 1 });
  });

  it.each([
    ['no object', 'Nie mogę pomóc.'],
    ['an object cut off in the middle', '{"a":1,"b":[1,2'],
    ['an empty answer', ''],
  ])('returns undefined for %s', (_, answer) => {
    expect(extractJson(answer)).toBeUndefined();
  });
});

describe('parseAnswer', () => {
  it('asks for shorter lists when the answer was cut off by the length limit', () => {
    const answer = parseAnswer('{"amounts":[{"value":1,"currency":"PLN"},{"val', valuesSchema);
    expect(answer).toEqual({ ok: false, errors: [expect.stringContaining('shorter')] });
  });
});
