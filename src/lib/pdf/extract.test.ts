import { describe, expect, it } from 'vitest';
import { MAX_PAGE_CHARS, MAX_READ_PAGES, MAX_TEXT_LAYER_CHARS } from '../../../shared/limits.ts';
import { extractText, type PdfSource } from './extract.ts';

/** A stand-in for a pdf.js document: one list of lines per page. */
function fakePdf(pages: string[][], title?: string): PdfSource {
  return {
    numPages: pages.length,
    getMetadata: () => Promise.resolve({ info: { Title: title } }),
    getPage: (page) =>
      Promise.resolve({
        getTextContent: () =>
          Promise.resolve({
            items: (pages[page - 1] ?? []).map((str) => ({ str, hasEOL: true })),
          }),
      }),
  };
}

const PARAGRAPH = 'Czynsz wynosi 4 500,00 zł miesięcznie.';

describe('extractText', () => {
  it('reads the text of every page with its line breaks', async () => {
    const pdf = fakePdf([['Umowa najmu lokalu', 'zawarta 4 maja 2026 r.'], [PARAGRAPH]]);
    const result = await extractText(pdf);
    expect(result.pageCount).toBe(2);
    expect(result.pages).toEqual([
      { page: 1, text: 'Umowa najmu lokalu\nzawarta 4 maja 2026 r.\n', source: 'text' },
      { page: 2, text: `${PARAGRAPH}\n`, source: 'text' },
    ]);
    expect(result.pagesWithoutText).toEqual([]);
    expect(result.truncated).toBe(false);
  });

  it('lists pages with almost no text, for example scans with a stamped page number', async () => {
    const pdf = fakePdf([[PARAGRAPH], [], ['Strona 3 z 4'], [PARAGRAPH]]);
    const result = await extractText(pdf);
    expect(result.pages.map(({ page }) => page)).toEqual([1, 4]);
    expect(result.pagesWithoutText).toEqual([2, 3]);
  });

  it.each([
    ['  Umowa nr 7/2026 ', 'Umowa nr 7/2026'],
    ['   ', null],
    [undefined, null],
  ])('reads the title %j from the metadata as %j', async (title, expected) => {
    expect((await extractText(fakePdf([[PARAGRAPH]], title))).pdfTitle).toBe(expected);
  });

  it('cuts text over the limit and stops reading', async () => {
    const page = ['x'.repeat(MAX_PAGE_CHARS)];
    const result = await extractText(fakePdf([page, page, page, page, page, []]));
    const length = result.pages.reduce((sum, { text }) => sum + text.length, 0);
    expect(length).toBe(MAX_TEXT_LAYER_CHARS);
    expect(result.truncated).toBe(true);
    expect(result.pageCount).toBe(6);
    expect(result.pagesWithoutText).toEqual([]); // page 6 was not read, so we claim nothing about it
  });

  it('stops at the limit of pages, even when they have no text', async () => {
    const scans = Array.from({ length: MAX_READ_PAGES }, () => []);
    const result = await extractText(fakePdf([[PARAGRAPH], ...scans]));
    expect(result.pagesWithoutText).toHaveLength(MAX_READ_PAGES - 1);
    expect(result.truncated).toBe(true);
  });

  it('cuts a single page that is longer than one part of the analysis', async () => {
    const result = await extractText(fakePdf([['x'.repeat(MAX_PAGE_CHARS + 1)], [PARAGRAPH]]));
    expect(result.pages[0]?.text).toHaveLength(MAX_PAGE_CHARS);
    expect(result.pages[1]?.page).toBe(2);
    expect(result.truncated).toBe(true);
  });
});
