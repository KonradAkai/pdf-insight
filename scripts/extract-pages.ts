import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { analyzeRequestSchema } from '../shared/schema/api.ts';
import { extractText } from '../src/lib/pdf/extract.ts';

/** Saves the request that the browser would send for a PDF. Input for bench-models.ts. */

const [pdfPath, requestPath] = process.argv.slice(2);
if (!pdfPath || !requestPath) {
  throw new Error('Usage: node scripts/extract-pages.ts <document.pdf> <request.json>');
}

const pdf = await getDocument({ data: new Uint8Array(await readFile(pdfPath)) }).promise;
const request = analyzeRequestSchema.parse({
  fileName: basename(pdfPath),
  ...(await extractText(pdf)),
});
await writeFile(requestPath, JSON.stringify(request, null, 2));

const characters = request.pages.reduce((sum, { text }) => sum + text.length, 0);
process.stdout.write(
  `${request.pages.length} pages with text, ${characters} characters -> ${requestPath}\n`,
);
