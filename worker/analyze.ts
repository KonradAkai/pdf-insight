import { keepGrounded } from '../shared/analysis/grounding.ts';
import { cutInstructions, cutQuotes } from '../shared/analysis/injection.ts';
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
import type { Env } from './env.ts';

/**
 * Turns the text of a document into the public result. The model only describes the content:
 * the file name, the page count, the warnings and the metadata are set by code, and an amount
 * or a date stays on its list only when code finds it in the text.
 */
export async function analyze(
  request: AnalyzeRequest,
  model: string,
  env: Env,
): Promise<AnalysisResult> {
  const startedAt = Date.now();
  const mock = env.AI_MODE === 'mock';
  const normalized = request.pages.map((page) => ({ ...page, text: normalizeText(page.text) }));
  const { pages, found } = cutFromPages(removeRepeatedLines(normalized), cutInstructions);
  const parts = splitPages(pages);
  // The title comes from the metadata of the file, so it can hide an instruction too.
  const pdfTitle = cutInstructions(normalizeText(request.pdfTitle ?? '')).text || null;

  const { data, usage } = mock
    ? { data: MOCK_ANSWER, usage: { calls: 0, inputTokens: 0, outputTokens: 0, neurons: 0 } }
    : await describeDocument(env, model, { ...request, pdfTitle, pages }, parts);

  // Amounts and dates from an instruction that only the model noticed do not count as confirmed.
  const reported = cutFromPages(pages, (text) => cutQuotes(text, data.suspiciousInstructions));
  const text = reported.pages.map((page) => page.text).join('\n');
  // The mock answer describes another document, so it cannot be checked against this one.
  const { answer, removed } = mock ? { answer: data, removed: [] } : keepGrounded(data, text);

  const warnings: Warning[] = [];
  const instructions = [...found, ...reported.found];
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
      usage: { ...usage, neurons: Math.round(usage.neurons * 10) / 10 },
    },
  } satisfies AnalysisResult);
}

/** Cuts instructions written for an AI out of every page and remembers where they were. */
function cutFromPages(pages: PageText[], cut: typeof cutInstructions) {
  const found: FoundInstruction[] = [];
  const cleaned = pages.map((page) => {
    const { text, quotes } = cut(page.text);
    found.push(...quotes.map((quote) => ({ page: page.page, quote })));
    return { ...page, text };
  });
  return { pages: cleaned, found };
}
