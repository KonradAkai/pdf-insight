import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { MAX_FILE_NAME_CHARS } from '../../../shared/limits.ts';
import type { AnalyzeRequest } from '../../../shared/schema/api.ts';
import { AppError } from '../../api/errors.ts';
import { extractText } from './extract.ts';
import { checkFile } from './file.ts';

/**
 * Turns the chosen file into a request for the API. Everything happens in the browser:
 * the file itself is never sent anywhere. Throws an AppError when the file cannot be analyzed.
 */
export async function readPdf(file: File): Promise<AnalyzeRequest> {
  const problem = await checkFile(file);
  if (problem) throw new AppError(problem);

  // Loaded on first use, so the start page stays light. The legacy build supports older Safari.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const loading = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    verbosity: pdfjs.VerbosityLevel.ERRORS,
  });

  try {
    const text = await extractText(await loading.promise);
    if (text.pages.length === 0) throw new AppError('PDF_NO_TEXT');
    return { fileName: file.name.slice(0, MAX_FILE_NAME_CHARS), ...text };
  } catch (error) {
    if (error instanceof AppError) throw error;
    const needsPassword = error instanceof Error && error.name === 'PasswordException';
    throw new AppError(needsPassword ? 'PDF_PASSWORD' : 'PDF_INVALID', { cause: error });
  } finally {
    await loading.destroy(); // frees the memory and the background thread
  }
}
