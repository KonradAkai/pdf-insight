import { keepGrounded } from '../shared/analysis/grounding.ts';
import { cutInstructions } from '../shared/analysis/injection.ts';
import { removeDuplicates } from '../shared/analysis/merge.ts';
import {
  injectionWarning,
  noTextPagesWarning,
  ocrWarning,
  truncatedWarning,
  ungroundedWarning,
  type FoundInstruction,
} from '../shared/analysis/warnings.ts';
import type { AnalyzeRequest, PageText } from '../shared/schema/api.ts';
import {
  analysisResultSchema,
  SCHEMA_VERSION,
  type AnalysisResult,
  type Warning,
} from '../shared/schema/result.ts';
import { splitPages } from '../shared/text/chunk.ts';
import { normalizeText, removeRepeatedLines } from '../shared/text/normalize.ts';
import { describeDocument } from './ai/describe.ts';
import { MOCK_ANSWER } from './ai/mock.ts';
import { neuronsUsed } from './ai/models.ts';
import type { Env } from './env.ts';

/**
 * Turns the text of a document into the public result. The model only describes the content:
 * the file name, the page count, the warnings and the metadata are set by code, and every
 * amount and date must be in the document.
 */
export async function analyze(
  request: AnalyzeRequest,
  model: string,
  env: Env,
): Promise<AnalysisResult> {
  const startedAt = Date.now();
  const mock = env.AI_MODE === 'mock';
  const { pages, instructions } = cleanPages(request.pages);
  const parts = splitPages(pages);
  // The title comes from the metadata of the file, so it can hide an instruction too.
  const pdfTitle = cutInstructions(request.pdfTitle ?? '').text || null;

  const { data, usage } = mock
    ? { data: MOCK_ANSWER, usage: { calls: 0, inputTokens: 0, outputTokens: 0 } }
    : await describeDocument(env, model, { ...request, pdfTitle }, parts);

  // The mock answer describes another document, so it cannot be checked against this one.
  const text = pages.map((page) => page.text).join('\n');
  const { answer, removed } = mock
    ? { answer: data, removed: [] }
    : keepGrounded(removeDuplicates(data), text);
  instructions.push(...findQuotes(answer.suspiciousInstructions, pages));

  const warnings: Warning[] = [];
  if (instructions.length > 0) warnings.push(injectionWarning(instructions));
  const ocrPages = request.pages.filter(({ source }) => source === 'ocr').map(({ page }) => page);
  if (ocrPages.length > 0) warnings.push(ocrWarning(ocrPages));
  if (request.pagesWithoutText.length > 0) {
    warnings.push(noTextPagesWarning(request.pagesWithoutText));
  }
  if (request.truncated) warnings.push(truncatedWarning());
  if (removed.length > 0) warnings.push(ungroundedWarning(removed));

  return analysisResultSchema.parse({
    document: {
      fileName: request.fileName,
      pages: request.pageCount,
      language: answer.language,
      type: answer.type,
      title: answer.title,
      date: answer.date,
    },
    summary: answer.summarySentences.join(' '),
    keyPoints: answer.keyPoints,
    entities: { organizations: answer.organizations, people: answer.people },
    amounts: answer.amounts,
    dates: answer.dates,
    keywords: answer.keywords,
    warnings,
    meta: {
      schemaVersion: SCHEMA_VERSION,
      model: mock ? 'mock' : model,
      analyzedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      chunks: parts.length,
      ocrPages,
      truncated: request.truncated,
      usage: {
        ...usage,
        neurons: mock ? 0 : neuronsUsed(model, usage.inputTokens, usage.outputTokens),
      },
    },
  } satisfies AnalysisResult);
}

/** Prepares the pages for the model and cuts out instructions written for an AI. */
function cleanPages(pages: PageText[]): { pages: PageText[]; instructions: FoundInstruction[] } {
  const normalized = pages.map((page) => ({ ...page, text: normalizeText(page.text) }));
  const instructions: FoundInstruction[] = [];
  const cleaned = removeRepeatedLines(normalized).map((page) => {
    const { text, quotes } = cutInstructions(page.text);
    instructions.push(...quotes.map((quote) => ({ page: page.page, quote })));
    return { ...page, text };
  });
  return { pages: cleaned, instructions };
}

/** Finds the page of every instruction reported by the model. Made-up quotes are ignored. */
function findQuotes(quotes: string[], pages: PageText[]): FoundInstruction[] {
  const simplify = (text: string) => text.replace(/\s+/g, ' ').toLowerCase();
  return quotes.flatMap((quote) => {
    const beginning = simplify(quote).slice(0, 40); // models shorten long quotes
    const source = pages.find(({ text }) => simplify(text).includes(beginning));
    return source ? [{ page: source.page, quote }] : [];
  });
}
