import { MAX_OCR_PAGES, MIN_PAGE_CHARS } from '../../../shared/limits.ts';
import type { PageText } from '../../../shared/schema/api.ts';
import type { ExtractedText } from './extract.ts';

/**
 * Adds the text of scanned pages, read one by one with readScan. A page that could not be read
 * stays on the list of pages without text, so the user still gets a warning about it.
 */
export async function addScans(
  text: ExtractedText,
  readScan: (page: number) => Promise<string>,
): Promise<ExtractedText> {
  const candidates = text.pagesWithoutText.slice(0, MAX_OCR_PAGES);
  const answers = await Promise.allSettled(candidates.map((page) => readScan(page)));

  const scans: PageText[] = [];
  answers.forEach((answer, index) => {
    const page = candidates[index];
    if (page === undefined || answer.status === 'rejected') return;
    if (answer.value.trim().length < MIN_PAGE_CHARS) return;
    scans.push({ page, text: answer.value, source: 'ocr' });
  });

  const pages = [...text.pages, ...scans].sort((first, second) => first.page - second.page);
  const failure = answers.find((answer) => answer.status === 'rejected');
  if (pages.length === 0 && failure) throw failure.reason;

  const read = new Set(scans.map(({ page }) => page));
  return {
    ...text,
    pages,
    pagesWithoutText: text.pagesWithoutText.filter((page) => !read.has(page)),
  };
}
