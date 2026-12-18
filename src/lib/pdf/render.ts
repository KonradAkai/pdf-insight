import type { PDFDocumentProxy } from 'pdfjs-dist';

/** Small print stays readable, and an A4 page takes only a few hundred kilobytes. */
const LONGER_SIDE_PX = 1600;
const JPEG_QUALITY = 0.8;

/** Draws a page and returns it as a JPEG data URL, ready to send to the API. */
export async function renderPage(pdf: PDFDocumentProxy, pageNumber: number): Promise<string> {
  const page = await pdf.getPage(pageNumber);
  const { width, height } = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: LONGER_SIDE_PX / Math.max(width, height) });

  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvas, viewport }).promise;
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}
