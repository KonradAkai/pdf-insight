import {
  MAX_PAGE_CHARS,
  MAX_PDF_TITLE_CHARS,
  MAX_READ_PAGES,
  MAX_TEXT_LAYER_CHARS,
  MIN_PAGE_CHARS,
} from '../../../shared/limits.ts';
import type { PageText } from '../../../shared/schema/api.ts';

/** The part of a pdf.js document that we use. Tests replace it with a fake. */
export interface PdfSource {
  numPages: number;
  getMetadata(): Promise<{ info: object }>;
  getPage(page: number): Promise<{ getTextContent(): Promise<{ items: object[] }> }>;
}

export interface ExtractedText {
  pageCount: number;
  pdfTitle: string | null;
  pages: PageText[];
  /** Pages with no text layer, most often scans. */
  pagesWithoutText: number[];
  /** True when the document was longer than we can analyze, so its end is missing. */
  truncated: boolean;
}

/** Reads the text layer page by page, up to the limits of one analysis. */
export async function extractText(pdf: PdfSource): Promise<ExtractedText> {
  const pages: PageText[] = [];
  const pagesWithoutText: number[] = [];
  let remainingChars = MAX_TEXT_LAYER_CHARS;
  let truncated = false;

  for (let page = 1; page <= pdf.numPages; page++) {
    if (remainingChars === 0 || page > MAX_READ_PAGES) {
      truncated = true;
      break;
    }
    const text = await readPage(pdf, page);
    if (text.replace(/\s/g, '').length < MIN_PAGE_CHARS) {
      pagesWithoutText.push(page);
      continue;
    }
    const kept = text.slice(0, Math.min(MAX_PAGE_CHARS, remainingChars));
    if (kept.length < text.length) truncated = true;
    remainingChars -= kept.length;
    pages.push({ page, text: kept, source: 'text' });
  }

  const { info } = await pdf.getMetadata();
  return {
    pageCount: pdf.numPages,
    pdfTitle: readTitle(info),
    pages,
    pagesWithoutText,
    truncated,
  };
}

/** pdf.js returns short pieces of text and marks the last piece of every line. */
async function readPage(pdf: PdfSource, pageNumber: number): Promise<string> {
  const page = await pdf.getPage(pageNumber);
  const { items } = await page.getTextContent();
  return items
    .map((item) => {
      if (!('str' in item) || typeof item.str !== 'string') return '';
      return 'hasEOL' in item && item.hasEOL ? `${item.str}\n` : item.str;
    })
    .join('');
}

function readTitle(info: object): string | null {
  const title = 'Title' in info && typeof info.Title === 'string' ? info.Title.trim() : '';
  return title.slice(0, MAX_PDF_TITLE_CHARS) || null;
}
