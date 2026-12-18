import { describe, expect, it } from 'vitest';
import { MAX_FILE_BYTES } from '../../../shared/limits.ts';
import { checkFile } from './file.ts';

const PDF_HEADER = '%PDF-1.7\n';

describe('checkFile', () => {
  it('accepts a PDF', async () => {
    const file = new File([PDF_HEADER, 'content'], 'umowa.pdf', { type: 'application/pdf' });
    expect(await checkFile(file)).toBeNull();
  });

  it('accepts a PDF with some bytes before the header, as pdf.js does', async () => {
    const file = new File(['\u0000'.repeat(500), PDF_HEADER], 'SKAN.PDF');
    expect(await checkFile(file)).toBeNull();
  });

  it.each([
    ['an empty file', new File([], 'umowa.pdf'), 'FILE_EMPTY'],
    ['a text file', new File(['Umowa'], 'umowa.txt', { type: 'text/plain' }), 'FILE_NOT_PDF'],
    ['a picture renamed to .pdf', new File(['\u0089PNG\r\n'], 'umowa.pdf'), 'FILE_NOT_PDF'],
    ['a PDF with another name', new File([PDF_HEADER], 'umowa.docx'), 'FILE_NOT_PDF'],
    [
      'a file over the limit',
      new File([PDF_HEADER, new Uint8Array(MAX_FILE_BYTES)], 'umowa.pdf'),
      'FILE_TOO_LARGE',
    ],
  ])('rejects %s', async (_name, file, code) => {
    expect(await checkFile(file)).toBe(code);
  });
});
