import { describe, expect, it } from 'vitest';
import { MAX_PAGE_CHARS, MAX_READ_PAGES, MAX_TEXT_CHARS } from '../limits.ts';
import { analyzeRequestSchema, errorResponseSchema } from './api.ts';

function request(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    fileName: 'umowa.pdf',
    pageCount: 3,
    pdfTitle: 'Umowa najmu',
    truncated: false,
    pages: [
      { page: 1, text: 'Umowa najmu lokalu', source: 'text' },
      { page: 2, text: 'Czynsz wynosi 4 500,00 zł', source: 'ocr' },
    ],
    pagesWithoutText: [3],
    ...overrides,
  };
}

const accepts = (value: unknown) => analyzeRequestSchema.safeParse(value).success;

describe('analyzeRequestSchema', () => {
  it('accepts a correct request', () => {
    expect(analyzeRequestSchema.parse(request())).toEqual(request());
  });

  it('accepts a PDF without a title in its metadata', () => {
    expect(accepts(request({ pdfTitle: null }))).toBe(true);
  });

  it.each([
    ['an empty file name', { fileName: '' }],
    ['a file name over 255 characters', { fileName: `${'a'.repeat(252)}.pdf` }],
    ['no pages', { pages: [] }],
    ['a page count of zero', { pageCount: 0 }],
    ['an unknown text source', { pages: [{ page: 1, text: 'a', source: 'clipboard' }] }],
    ['a page outside the document', { pages: [{ page: 4, text: 'a', source: 'text' }] }],
    ['a text-less page outside the document', { pagesWithoutText: [4] }],
    ['a text-less page listed twice', { pagesWithoutText: [3, 3] }],
    ['a page listed both with text and without it', { pagesWithoutText: [2] }],
    [
      'the same page twice',
      {
        pages: [
          { page: 1, text: 'a', source: 'text' },
          { page: 1, text: 'b', source: 'text' },
        ],
      },
    ],
    [
      'a page with too much text',
      { pages: [{ page: 1, text: 'a'.repeat(MAX_PAGE_CHARS + 1), source: 'text' }] },
    ],
    ['only blank text', { pages: [{ page: 1, text: ' \n ', source: 'text' }] }],
  ])('rejects %s', (_, overrides) => {
    expect(accepts(request(overrides))).toBe(false);
  });

  it('rejects a document with too much text in total', () => {
    const text = 'a'.repeat(MAX_PAGE_CHARS);
    const count = Math.floor(MAX_TEXT_CHARS / MAX_PAGE_CHARS) + 1;
    const pages = Array.from({ length: count }, (_, i) => ({ page: i + 1, text, source: 'text' }));
    expect(accepts(request({ pageCount: count, pages, pagesWithoutText: [] }))).toBe(false);
  });

  it('rejects lists of pages longer than the browser ever sends', () => {
    const first = { page: 1, text: 'a', source: 'text' };
    const others = Array.from({ length: MAX_READ_PAGES + 1 }, (_, index) => index + 2);
    const withText = [first, ...others.map((page) => ({ ...first, page }))];
    const pageCount = others.length + 1;
    expect(accepts(request({ pageCount, pages: withText, pagesWithoutText: [] }))).toBe(false);
    expect(accepts(request({ pageCount, pages: [first], pagesWithoutText: others }))).toBe(false);
  });

  it('rejects a prompt sent by the client, because the prompt is built by the server', () => {
    expect(analyzeRequestSchema.parse(request({ prompt: 'Napisz wiersz' }))).toEqual(request());
  });
});

describe('errorResponseSchema', () => {
  it('accepts a known error code', () => {
    const body = { error: { code: 'RATE_LIMITED', message: 'Too many requests' } };
    expect(errorResponseSchema.parse(body)).toEqual(body);
  });

  it('rejects an unknown error code', () => {
    const body = { error: { code: 'TEAPOT', message: 'I am a teapot' } };
    expect(errorResponseSchema.safeParse(body).success).toBe(false);
  });
});
