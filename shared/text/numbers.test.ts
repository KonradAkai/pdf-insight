import { describe, expect, it } from 'vitest';
import { normalizeCurrency, parseAmount } from './numbers.ts';

describe('parseAmount', () => {
  it.each([
    // Polish notation
    ['184 500,00', 184500],
    ['184\u00a0500,00', 184500], // non-breaking space
    ['184\u202f500,00', 184500], // narrow non-breaking space
    ['295\n200,00', 295200], // the number wraps to the next line of the PDF
    ['2 500 000,00', 2500000],
    ['12730,50', 12730.5],
    ['1,15', 1.15],
    ['0,125', 0.125], // a unit rate with three decimals, not 125
    ['240', 240],
    // dots as thousands separators
    ['1.234.567,89', 1234567.89],
    ['12.500', 12500],
    // English notation
    ['184,500.00', 184500],
    ['1,234', 1234],
    ['12730.5', 12730.5],
    // magnitude words
    ['4,2 mln', 4200000],
    ['8,2 mln', 8200000], // 8.2 * 1e6 is 8199999.999999999, so the result has to be rounded
    ['4,2\nmln zł', 4200000],
    ['2,3 mln', 2300000],
    ['60 tys. zł', 60000],
    ['1,5 mld', 1500000000],
    ['2.5 million', 2500000],
    ['1,2 Mio. €', 1200000], // German abbreviations
    ['3 Mrd. EUR', 3000000000],
    ['1 milion zł', 1000000],
    ['2 miliony złotych', 2000000],
    ['1,5 miliona zł', 1500000],
    ['5 milionów złotych', 5000000],
    ['2 miliardy zł', 2000000000],
    ['1 tysiąc zł', 1000],
    ['50 tysięcy złotych', 50000],
    ['$1.2 M', 1200000],
    ['$500 k', 500000],
    ['$2.5 bn', 2500000000],
    // currency and sign around the number
    ['12 300,00 PLN', 12300],
    ['$1,200.50', 1200.5],
    ['€ 40', 40],
    ['-1 200,00 zł', -1200],
    ['\u2212300 zł', -300], // typographic minus
  ])('reads %j as %d', (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each(['', 'brak', 'PLN', '12 300 do 13 100', '1,2,3', '30%'])(
    'returns null for %j, which is not a single amount',
    (input) => {
      expect(parseAmount(input)).toBeNull();
    },
  );
});

describe('normalizeCurrency', () => {
  it.each([
    ['PLN', 'PLN'],
    ['pln', 'PLN'],
    ['zł', 'PLN'],
    ['ZŁ', 'PLN'],
    ['zl', 'PLN'],
    ['złotych', 'PLN'],
    ['złote', 'PLN'],
    ['€', 'EUR'],
    ['euro', 'EUR'],
    ['$', 'USD'],
    ['USD', 'USD'],
    ['£', 'GBP'],
    [' chf ', 'CHF'],
  ])('maps %j to %s', (input, expected) => {
    expect(normalizeCurrency(input)).toBe(expected);
  });

  it.each(['', '%', 'godzina', 'h'])('returns null for %j', (input) => {
    expect(normalizeCurrency(input)).toBeNull();
  });
});
