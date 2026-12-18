import { MAX_FILE_BYTES } from '../../../shared/limits.ts';
import type { AppErrorCode } from '../../api/errors.ts';

/** Returns the reason to reject the file, or null when it looks like a PDF we can open. */
export async function checkFile(file: File): Promise<AppErrorCode | null> {
  if (file.size === 0) return 'FILE_EMPTY';
  const namedLikePdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
  if (!namedLikePdf || !(await hasPdfHeader(file))) return 'FILE_NOT_PDF';
  if (file.size > MAX_FILE_BYTES) return 'FILE_TOO_LARGE';
  return null;
}

/** The name can lie, the header cannot. Readers look for it in the first 1024 bytes. */
async function hasPdfHeader(file: File): Promise<boolean> {
  const beginning = await file.slice(0, 1024).text();
  return beginning.includes('%PDF-');
}
