import { describe, expect, it } from 'vitest';
import { indexText } from './grounding.ts';

describe('hasAmount', () => {
  it.each([
    ['czynsz 4 500,00 zł netto', 4500],
    ['kaucja: 9\u00a0000,50 zł.', 9000.5],
    ['łącznie 295\n200,00 zł', 295200], // broken by the end of a line
    ['(opłata 2 150 EUR)', 2150],
    ['a total of €12,300.50, net', 12300.5],
    ['USD 890 per month', 890],
    ['obrót 4,2\nmln zł', 4200000],
    ['ein Umsatz von 1,2 Mio. € im Jahr', 1200000],
    ['korekta −300,00 zł', -300],
    ['korekta −300,00 zł', 300],
    ['Razem 184 500,00', 184500], // a table cell without a currency
    ['Licencja 2 500 1 000', 500], // neighbouring cells: 2 pcs, 500 each, 1 000 in total
    ['Licencja 2 500 1 000', 1000],
  ])('finds the amount in %j', (text, value) => {
    expect(indexText(text).hasAmount(value)).toBe(true);
  });

  it.each([
    ['czynsz 4 500,00 zł', 4600],
    ['czynsz 4 500,50 zł', 4500],
    ['premia 15% ceny', 15],
    ['zapłata do 12.03.2026 r.', 2026],
  ])('does not accept an amount that is not in %j', (text, value) => {
    expect(indexText(text).hasAmount(value)).toBe(false);
  });

  it('accepts a small whole number only as money, because "1" is in every document', () => {
    expect(indexText('§ 1. Definicje, strona 1 z 12').hasAmount(1)).toBe(false);
    expect(indexText('opłata 1 zł').hasAmount(1)).toBe(true);
    expect(indexText('opłata 1,00').hasAmount(1)).toBe(true);
    expect(indexText('rekompensata EUR 40').hasAmount(40)).toBe(true);
  });
});

describe('hasDate', () => {
  it.each([
    ['zawarta 12.03.2026 r. w Gdyni', '2026-03-12'],
    ['od 1 kwietnia 2026 r.', '2026-04-01'],
    ['do 31\ngrudnia 2025 r.', '2025-12-31'],
    ['(wtorek, 24 lutego 2026)', '2026-02-24'],
    ['dated March 12, 2026.', '2026-03-12'],
    ['issued on 2026-03-12', '2026-03-12'],
    ['w dniach 3–5 maja 2026 r.', '2026-05-03'],
    ['od 1 do 31 maja 2026 r.', '2026-05-01'],
    ['od 1 do 31 maja 2026 r.', '2026-05-31'],
    ['od 3 kwietnia do 5 maja 2026 r.', '2026-04-03'],
    ['data: 12.03.26', '2026-03-12'],
    ['due 03/12/2026', '2026-03-12'], // month first, as in the USA
    ['due 03/12/2026', '2026-12-03'],
  ])('finds the date in %j', (text, date) => {
    expect(indexText(text).hasDate(date)).toBe(true);
  });

  it.each([
    ['zawarta 12.03.2026 r.', '2026-04-12'],
    ['zawarta 12.03.2026 r.', '2026-12-03'],
    ['od 1 kwietnia 2026 r.', '2026-05-01'],
    ['dated March 12, 2026', '2026-04-12'],
    ['w 2026 r. w ciągu 14 dni', '2026-03-14'],
  ])('does not accept a date that is not in %j', (text, date) => {
    expect(indexText(text).hasDate(date)).toBe(false);
  });

  it('checks only the day and the year when the month name is in another language', () => {
    const index = indexText('Vertrag vom 12. März 2026, firmado el 5 de mayo de 2026');
    expect(index.hasDate('2026-03-12')).toBe(true);
    expect(index.hasDate('2026-05-05')).toBe(true);
    expect(index.hasDate('2026-03-13')).toBe(false);
    expect(index.hasDate('2025-03-12')).toBe(false);
  });

  it('accepts both ends of a range in another language', () => {
    const index = indexText('Die Arbeiten dauern vom 3. bis 5. Mai 2026.');
    expect(index.hasDate('2026-05-03')).toBe(true);
    expect(index.hasDate('2026-05-05')).toBe(true);
  });

  it('does not take a number from a table row for the day of the next month', () => {
    const index = indexText('styczeń 2026 99,95% 0 1 12 1,5 h\nluty 2026 99,80% 0 2 9 2,1 h');
    expect(index.hasDate('2026-01-01')).toBe(false);
    expect(index.hasDate('2026-02-01')).toBe(false);
  });
});
