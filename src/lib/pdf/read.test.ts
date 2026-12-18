import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readPdf } from './read.ts';

/** pdf.js is replaced, because the repository must not contain any PDF files. */
const pdfjs = vi.hoisted(() => ({ open: vi.fn(), destroy: vi.fn() }));
vi.mock('pdfjs-dist/legacy/build/pdf.mjs', () => ({
  GlobalWorkerOptions: {},
  VerbosityLevel: { ERRORS: 0 },
  getDocument: () => ({ promise: pdfjs.open() as unknown, destroy: pdfjs.destroy }),
}));

const FILE = new File(['%PDF-1.7 '], 'umowa.pdf', { type: 'application/pdf' });

const read = () => readPdf(FILE, new AbortController().signal, vi.fn());

function pdfWithText(str: string) {
  return {
    numPages: 1,
    getMetadata: () => Promise.resolve({ info: {} }),
    getPage: () =>
      Promise.resolve({
        getTextContent: () => Promise.resolve({ items: [{ str, hasEOL: true }] }),
      }),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('readPdf', () => {
  it('returns a request for the API', async () => {
    pdfjs.open.mockResolvedValue(pdfWithText('Umowa najmu lokalu użytkowego'));
    await expect(read()).resolves.toMatchObject({
      fileName: 'umowa.pdf',
      pageCount: 1,
      pages: [{ page: 1, text: 'Umowa najmu lokalu użytkowego\n', source: 'text' }],
    });
  });

  it.each([
    ['PasswordException', 'PDF_PASSWORD'],
    ['InvalidPDFException', 'PDF_INVALID'],
  ])('turns %s of pdf.js into %s', async (name, code) => {
    pdfjs.open.mockRejectedValue(Object.assign(new Error('pdf.js'), { name }));
    await expect(read()).rejects.toMatchObject({ code });
  });

  it('frees the document also after an error', async () => {
    pdfjs.open.mockRejectedValue(new Error('pdf.js'));
    await expect(read()).rejects.toThrow();
    expect(pdfjs.destroy).toHaveBeenCalledOnce();
  });
});
