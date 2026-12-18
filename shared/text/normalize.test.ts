import { describe, expect, it } from 'vitest';
import { normalizeText, removeRepeatedLines } from './normalize.ts';

describe('normalizeText', () => {
  it.each([
    ['ligatures', 'o\uFB01cer', 'oficer'],
    ['non-breaking spaces', '4\u00a0500,00\u202fzł', '4 500,00 zł'],
    ['non-breaking hyphens', 'Go\u2011live', 'Go-live'],
    ['soft hyphens', 'wypo\u00adwiedzenie', 'wypowiedzenie'],
    ['zero-width characters', 'zig\u200bnoruj', 'zignoruj'],
    ['repeated spaces', 'Razem   4 500,00 ', 'Razem 4 500,00'],
  ])('cleans %s', (_name, input, expected) => {
    expect(normalizeText(input)).toBe(expected);
  });

  it('keeps line breaks, but not empty space around them', () => {
    expect(normalizeText('Umowa \n  najmu\n\n\n\nStrony\n')).toBe('Umowa\nnajmu\n\nStrony');
  });
});

describe('removeRepeatedLines', () => {
  const page = (number: number, body: string) => ({
    page: number,
    text: `Alfa sp. z o.o., umowa 7/2026\n${body}\nWersja 2.0, strona ${number} z 9`,
  });

  it('keeps the header and the footer only on the first page', () => {
    const pages = [page(1, 'Najem'), page(2, 'Czynsz'), page(3, 'Kaucja'), page(4, 'Podpisy')];
    const texts = removeRepeatedLines(pages).map(({ text }) => text);
    expect(texts).toEqual([pages[0]?.text, 'Czynsz', 'Kaucja', 'Podpisy']);
  });

  it('keeps them on the second page when the first one is a cover without them', () => {
    const cover = { page: 1, text: 'OFERTA' };
    const pages = [cover, page(2, 'Zakres'), page(3, 'Cena'), page(4, 'Terminy')];
    const texts = removeRepeatedLines(pages).map(({ text }) => text);
    expect(texts).toEqual(['OFERTA', pages[1]?.text, 'Cena', 'Terminy']);
  });

  it('removes lines only from the edges of a page', () => {
    const company = 'Alfa sp. z o.o., umowa 7/2026';
    const body = `Strony\nWynajmujący:\n${company}\nNajemca:\nBeta S.A.`;
    const pages = [page(1, 'Najem'), page(2, body), page(3, 'Kaucja')];
    expect(removeRepeatedLines(pages)[1]?.text).toBe(body);
  });

  it('keeps similar lines with different numbers, because they can be real data', () => {
    const pages = [100, 200, 300].map((total, index) => ({
      page: index + 1,
      text: `Faktura ${total}/2026\nNabywca\nUsługa\nTermin płatności\nRazem: ${total},00 zł`,
    }));
    const texts = removeRepeatedLines(pages).map(({ text }) => text);
    expect(texts[2]).toContain('Faktura 300/2026');
    expect(texts[2]).toContain('Razem: 300,00 zł');
  });

  it('does nothing in a document with two pages', () => {
    const pages = [page(1, 'Najem'), page(2, 'Czynsz')];
    expect(removeRepeatedLines(pages)).toEqual(pages);
  });
});
