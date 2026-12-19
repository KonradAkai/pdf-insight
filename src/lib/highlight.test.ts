import { describe, expect, it } from 'vitest';
import { splitByKind } from './highlight.ts';

/** Only the highlighted pieces, for example "amount: 4 500,00 zł". */
const found = (text: string) =>
  splitByKind(text).flatMap(({ kind, text }) => (kind ? [`${kind}: ${text}`] : []));

describe('splitByKind', () => {
  it('cuts the text without losing a letter', () => {
    const text = 'Czynsz 4 500,00 zł płatny od 1 czerwca 2026 r.\nKaucja: 9 000 PLN.';

    expect(splitByKind(text).map((piece) => piece.text)).toEqual([
      'Czynsz ',
      '4 500,00 zł',
      ' płatny od ',
      '1 czerwca 2026',
      ' r.\nKaucja: ',
      '9 000 PLN',
      '.',
    ]);
  });

  it.each([
    ['z dnia 04.05.2026 w Krakowie', ['date: 04.05.2026']],
    ['ważne do 2028-05-31', ['date: 2028-05-31']],
    ['due on 30 June 2026', ['date: 30 June 2026']],
  ])('finds dates: %s', (text, expected) => {
    expect(found(text)).toEqual(expected);
  });

  it.each([
    ['razem 120,50 EUR', ['amount: 120,50 EUR']],
    ['Total: €1,250.00 due', ['amount: €1,250.00']],
    ['price $ 99 only', ['amount: $ 99']],
  ])('finds amounts: %s', (text, expected) => {
    expect(found(text)).toEqual(expected);
  });

  it('leaves ordinary numbers alone', () => {
    expect(found('Lokal 120 m², § 4 ust. 2, tel. 600 100 200')).toEqual([]);
  });

  it('returns the whole text as one piece when nothing was found', () => {
    expect(splitByKind('Umowa najmu')).toEqual([{ text: 'Umowa najmu' }]);
  });
});
