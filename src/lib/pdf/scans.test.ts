import { describe, expect, it, vi } from 'vitest';
import type { ExtractedText } from './extract.ts';
import { addScans } from './scans.ts';

const TEXT: ExtractedText = {
  pageCount: 4,
  pdfTitle: null,
  pages: [
    { page: 1, text: 'Umowa najmu', source: 'text' },
    { page: 4, text: 'Podpisy stron', source: 'text' },
  ],
  pagesWithoutText: [2, 3],
  truncated: false,
};

describe('addScans', () => {
  it('puts the text of scans between the other pages', async () => {
    const result = await addScans(TEXT, (page) => Promise.resolve(`Treść skanu strony ${page}`));
    expect(result.pages).toEqual([
      { page: 1, text: 'Umowa najmu', source: 'text' },
      { page: 2, text: 'Treść skanu strony 2', source: 'ocr' },
      { page: 3, text: 'Treść skanu strony 3', source: 'ocr' },
      { page: 4, text: 'Podpisy stron', source: 'text' },
    ]);
    expect(result.pagesWithoutText).toEqual([]);
  });

  it('still lists a page that is empty or could not be read', async () => {
    const result = await addScans(TEXT, (page) =>
      page === 2 ? Promise.resolve('  \n') : Promise.reject(new Error('AI_BUSY')),
    );
    expect(result.pages).toEqual(TEXT.pages);
    expect(result.pagesWithoutText).toEqual([2, 3]);
  });

  it('reads at most three pages', async () => {
    const read = vi.fn(() => Promise.resolve('Treść zeskanowanej strony'));
    const result = await addScans({ ...TEXT, pageCount: 7, pagesWithoutText: [2, 3, 5, 6] }, read);
    expect(read.mock.calls).toEqual([[2], [3], [5]]);
    expect(result.pagesWithoutText).toEqual([6]);
  });

  it('reports the reason when nothing at all could be read', async () => {
    const onlyScans = { ...TEXT, pages: [], pagesWithoutText: [1, 2] };
    const quota = new Error('AI_QUOTA_EXHAUSTED');
    await expect(addScans(onlyScans, () => Promise.reject(quota))).rejects.toBe(quota);
    await expect(addScans(onlyScans, () => Promise.resolve(''))).resolves.toEqual(onlyScans);
  });
});
