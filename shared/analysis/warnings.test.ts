import { describe, expect, it } from 'vitest';
import { noTextPagesWarning, ocrWarning } from './warnings.ts';

describe('noTextPagesWarning', () => {
  it.each([
    [[11], 'Strona 11 nie zawiera tekstu (to prawdopodobnie skan) i nie została odczytana'],
    [[3, 4], 'Strony 3 i 4 nie zawierają tekstu (to prawdopodobnie skany) i nie zostały odczytane'],
    [[3, 4, 9], 'Strony 3, 4 i 9 nie zawierają tekstu'],
    [[4, 5, 6, 7], 'Strony 4-7 nie zawierają tekstu'],
    [[1, 3, 4, 5, 9], 'Strony 1, 3-5 i 9 nie zawierają tekstu'],
  ])('names the pages %j in correct Polish', (pages, expected) => {
    const warning = noTextPagesWarning(pages);
    expect(warning.message).toContain(expected);
    expect(warning.pages).toEqual(pages);
  });
});

describe('ocrWarning', () => {
  it.each([
    [[11], 'Strona 11 to skan'],
    [[3, 4], 'Strony 3 i 4 to skany'],
  ])('names the scanned pages %j', (pages, expected) => {
    expect(ocrWarning(pages).message).toContain(expected);
    expect(ocrWarning(pages).pages).toEqual(pages);
  });
});
