import { describe, expect, it } from 'vitest';
import { indexText } from './grounding.ts';

describe('hasAmount', () => {
  it.each([
    ['czynsz 4 500,00 zł netto', 4500],
    ['kaucja: 9\u00a0000,50 zł.', 9000.5],
    ['łącznie 295\n200,00 zł', 295200], // broken by the end of a line
    ['(opłata 2 350 EUR)', 2350],
    ['a total of €13,400.50, net', 13400.5],
    ['USD 790 per month', 790],
    ['obrót 4,2\nmln zł', 4200000],
    ['ein Umsatz von 1,2 Mio. € im Jahr', 1200000],
    ['korekta −300,00 zł', -300],
    ['korekta −300,00 zł', 300],
    ['Razem 148 200,00', 148200], // a table cell without a currency
    ['Licencja 2 500 1 000', 500], // neighbouring cells: 2 pcs, 500 each, 1 000 in total
    ['Licencja 2 500 1 000', 1000],
    ['stawka 95 zł/h netto', 95], // a unit glued to the currency
    ['only $29/month per user', 29],
    ['Cena 4.500,00zł/mc', 4500],
    ['opłata 50 zł+VAT', 50],
    ['kapitał 5 milionów złotych', 5000000],
    ['revenue of $1.2M in 2025', 1200000],
    ['stawka 10-20 zł za sztukę', 10], // both ends of a range
    ['stawka 10-20 zł za sztukę', 20],
    ['budżet 1 000 – 2 000 zł', 1000],
    ['widełki 5.000-10.000 EUR', 5000],
    ['widełki 5.000-10.000 EUR', 10000],
    ['olej 6,459 zł/l', 6.459], // a unit price with three decimals
    ["Total CHF 1'234.50", 1234.5],
  ])('finds the amount in %j', (text, value) => {
    expect(indexText(text).hasAmount(value)).toBe(true);
  });

  it.each([
    ['czynsz 4 500,00 zł', 4600],
    ['czynsz 4 500,50 zł', 4500],
    ['premia 15% ceny', 15],
    ['wzrost o 150%', 150],
    ['umowa nr 250/2026', 250],
    ['etap 1 – 500 zł', 1], // a dash after a number, not a range
    ['zapłata do 11.05.2026 r.', 2026],
    ['eine Miete von 1.200 €', 1.2], // the dot separates thousands
  ])('does not accept an amount that is not in %j', (text, value) => {
    expect(indexText(text).hasAmount(value)).toBe(false);
  });

  it('accepts a small whole number only as money, because "1" is in every document', () => {
    expect(indexText('§ 1. Definicje, strona 1 z 14').hasAmount(1)).toBe(false);
    expect(indexText('opłata 1 zł').hasAmount(1)).toBe(true);
    expect(indexText('opłata 1,00').hasAmount(1)).toBe(true);
    expect(indexText('rekompensata EUR 40').hasAmount(40)).toBe(true);
  });
});

describe('hasDate', () => {
  it.each([
    ['zawarta 11.05.2026 r. w Gdyni', '2026-05-11'],
    ['od 1 sierpnia 2026 r.', '2026-08-01'],
    ['do 31\ngrudnia 2025 r.', '2025-12-31'],
    ['(środa, 17 czerwca 2026)', '2026-06-17'],
    ['dated May 11, 2026.', '2026-05-11'],
    ['issued on 2026-05-11', '2026-05-11'],
    ['w dniach 3–5 maja 2026 r.', '2026-05-03'],
    ['od 1 do 31 maja 2026 r.', '2026-05-01'],
    ['od 1 do 31 maja 2026 r.', '2026-05-31'],
    ['od 3 kwietnia do 5 maja 2026 r.', '2026-04-03'],
    ['data: 11.05.26', '2026-05-11'],
    ['due 05/11/2026', '2026-05-11'], // month first, as in the USA
    ['due 05/11/2026', '2026-11-05'],
    ['z dnia 11.05.2026r. w Gdyni', '2026-05-11'], // no space before "r."
    ['z dnia 11 maja 2026roku', '2026-05-11'],
    ['okres 01.05.2026-31.05.2026', '2026-05-01'],
    ['okres 01.05.2026-31.05.2026', '2026-05-31'],
    ['okres 01.05-31.05.2026', '2026-05-01'], // the year stands only in the second date
    ['od 01.05 do 31.05.2026 r.', '2026-05-01'],
    ['Warszawa,04.05.2026', '2026-05-04'],
    ['podpisano 2026-05-04T10:15:00Z', '2026-05-04'],
    ['data: 2026/05/04', '2026-05-04'],
    ['from April 3 to May 5, 2026', '2026-04-03'],
    ['from April 3 to May 5, 2026', '2026-05-05'],
    ['w dniach 30 kwietnia, 3 maja 2026 r.', '2026-05-03'],
    ['w dniach 10-12 i 17 kwietnia 2026 r.', '2026-04-10'],
    ['w dniach 5 i 10-12 kwietnia 2026 r.', '2026-04-05'],
    ['Data: 11 05 2026', '2026-05-11'], // boxes of a form
  ])('finds the date in %j', (text, date) => {
    expect(indexText(text).hasDate(date)).toBe(true);
  });

  it.each([
    ['zawarta 11.05.2026 r.', '2026-06-11'],
    ['zawarta 11.05.2026 r.', '2026-11-05'],
    ['od 1 sierpnia 2026 r.', '2026-09-01'],
    ['dated May 11, 2026', '2026-06-11'],
    ['w 2026 r. w ciągu 14 dni', '2026-03-14'],
    ['wyniki za Q4 2025', '2025-10-04'],
    ['Wersja 1.4 · 17.06.2026', '2026-04-01'], // the number of a version, not a day
    ['raport za okresy 2026-01, 2026-02', '2026-02-01'], // months, not days
    ['faktura za okres 01-2026', '2026-07-01'],
  ])('does not accept a date that is not in %j', (text, date) => {
    expect(indexText(text).hasDate(date)).toBe(false);
  });

  it('checks only the day and the year when the month name is in another language', () => {
    const index = indexText('Vertrag vom 14. März 2026, firmado el 5 de mayo de 2026');
    expect(index.hasDate('2026-03-14')).toBe(true);
    expect(index.hasDate('2026-05-05')).toBe(true);
    expect(index.hasDate('2026-03-13')).toBe(false);
    expect(index.hasDate('2025-03-14')).toBe(false);
  });

  it('accepts both ends of a range in another language', () => {
    const index = indexText('Die Arbeiten dauern vom 3. bis 5. Mai 2026.');
    expect(index.hasDate('2026-05-03')).toBe(true);
    expect(index.hasDate('2026-05-05')).toBe(true);
  });

  it('does not take a number from a table row for the day of the next month', () => {
    const index = indexText('maj 2026 98,40% 0 1 14 2,5 h\nczerwiec 2026 98,70% 0 2 8 3,1 h');
    expect(index.hasDate('2026-05-01')).toBe(false);
    expect(index.hasDate('2026-06-01')).toBe(false);
  });
});
