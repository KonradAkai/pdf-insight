import { describe, expect, it } from 'vitest';
import { MAX_PAGE_CHARS, MAX_PARTS, MAX_TEXT_CHARS, PART_CHARS } from '../limits.ts';
import type { PageText } from '../schema/api.ts';
import { splitPages } from './chunk.ts';

/** Pages with the given numbers of characters. */
const document = (...lengths: number[]): PageText[] =>
  lengths.map((length, index) => ({ page: index + 1, text: 'a'.repeat(length), source: 'text' }));

const pageNumbers = (parts: PageText[][]) => parts.map((part) => part.map(({ page }) => page));

describe('splitPages', () => {
  it('keeps a short document in one part', () => {
    const pages = document(PART_CHARS / 2, PART_CHARS / 2);
    expect(splitPages(pages)).toEqual([pages]);
  });

  it('splits a longer document into parts of similar length, between pages', () => {
    const page = PART_CHARS / 2;
    const parts = splitPages(document(page, page, page, page, page));
    expect(pageNumbers(parts)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('makes longer parts of a very long document, not more of them', () => {
    const parts = splitPages(document(...Array.from({ length: 10 }, () => 12_000)));
    expect(pageNumbers(parts)).toEqual([
      [1, 2],
      [3, 4],
      [5, 6],
      [7, 8],
      [9, 10],
    ]);
  });

  it.each([
    ['many short pages', document(...Array.from({ length: 240 }, () => 500))],
    ['a very long page next to short ones', document(30_000, 1000, 30_000, 1000)],
    ['the longest pages', document(...Array.from({ length: 4 }, () => MAX_PAGE_CHARS))],
    ['an empty last page', document(30_000, 30_000, 30_000, 30_000, 0)],
    ['uneven pages', document(29_000, 10, 30_000, 25_000, 400, 30_000, 5_000)],
    ['pages without any text', document(0, 0)],
  ])('puts every page in exactly one part: %s', (_, pages) => {
    const total = pages.reduce((sum, { text }) => sum + text.length, 0);
    expect(total).toBeLessThanOrEqual(MAX_TEXT_CHARS);

    const parts = splitPages(pages);
    expect(parts.flat()).toEqual(pages); // in order, nothing lost
    expect(parts.length).toBeLessThanOrEqual(MAX_PARTS);
    expect(parts.every((part) => part.length > 0)).toBe(true);
  });
});
