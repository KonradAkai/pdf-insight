import { describe, expect, it } from 'vitest';
import { MAX_CHUNKS, MAX_PAGE_CHARS, MAX_TEXT_CHARS, SINGLE_CALL_MAX_CHARS } from '../limits.ts';
import type { PageText } from '../schema/api.ts';
import { splitPages } from './chunk.ts';

/** Pages with the given numbers of characters. */
const document = (...lengths: number[]): PageText[] =>
  lengths.map((length, index) => ({ page: index + 1, text: 'a'.repeat(length), source: 'text' }));

const pageNumbers = (parts: PageText[][]) => parts.map((part) => part.map(({ page }) => page));

describe('splitPages', () => {
  it('keeps a document that fits in one call in one part', () => {
    const pages = document(30_000, 30_000);
    expect(splitPages(pages)).toEqual([pages]);
  });

  it('splits a longer document into parts of similar length, between pages', () => {
    const parts = splitPages(document(20_000, 20_000, 20_000, 20_000));
    expect(pageNumbers(parts)).toEqual([[1, 2], [3], [4]]);
  });

  it('leaves no empty part next to a very long page', () => {
    const parts = splitPages(document(30_000, 1000, 30_000, 1000));
    expect(parts.every((part) => part.length > 0)).toBe(true);
    expect(pageNumbers(parts).flat()).toEqual([1, 2, 3, 4]);
  });

  it.each([
    ['many short pages', document(...Array.from({ length: 240 }, () => 500))],
    ['pages just above half of a part', document(...Array.from({ length: 7 }, () => 17_000))],
    ['the longest pages', document(...Array.from({ length: 4 }, () => MAX_PAGE_CHARS))],
    ['an empty last page', document(30_000, 30_000, 30_000, 30_000, 0)],
    ['uneven pages', document(29_000, 10, 30_000, 25_000, 400, 30_000, 5_000)],
  ])('never exceeds the limits: %s', (_, pages) => {
    const total = pages.reduce((sum, { text }) => sum + text.length, 0);
    expect(total).toBeLessThanOrEqual(MAX_TEXT_CHARS);

    const parts = splitPages(pages);
    expect(parts.length).toBeLessThanOrEqual(MAX_CHUNKS);
    expect(parts.flat()).toEqual(pages); // every page once, in order
    for (const part of parts) {
      const length = part.reduce((sum, { text }) => sum + text.length, 0);
      expect(length).toBeLessThanOrEqual(SINGLE_CALL_MAX_CHARS);
    }
  });
});
