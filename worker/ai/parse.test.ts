import { describe, expect, it } from 'vitest';
import { extractJson } from './parse.ts';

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
