import { noTextPagesWarning, truncatedWarning } from '../shared/analysis/warnings.ts';
import type { AnalyzeRequest } from '../shared/schema/api.ts';
import {
  analysisResultSchema,
  SCHEMA_VERSION,
  type AnalysisResult,
  type Warning,
} from '../shared/schema/result.ts';
import { MOCK_ANSWER } from './ai/mock.ts';
import { neuronsUsed } from './ai/models.ts';
import { buildMessages } from './ai/prompt.ts';
import { askModel } from './ai/run.ts';
import type { Env } from './env.ts';

/**
 * Turns the text of a document into the public result. The model only describes the content:
 * the file name, the page count, the warnings and the metadata are set by code.
 */
export async function analyze(
  request: AnalyzeRequest,
  model: string,
  env: Env,
): Promise<AnalysisResult> {
  const startedAt = Date.now();
  const mock = env.AI_MODE === 'mock';
  const { data, usage } = mock
    ? { data: MOCK_ANSWER, usage: { inputTokens: 0, outputTokens: 0 } }
    : await askModel(env, model, buildMessages(request));

  const warnings: Warning[] = [];
  if (request.pagesWithoutText.length > 0) {
    warnings.push(noTextPagesWarning(request.pagesWithoutText));
  }
  if (request.truncated) warnings.push(truncatedWarning());

  return analysisResultSchema.parse({
    document: {
      fileName: request.fileName,
      pages: request.pageCount,
      language: data.language,
      type: data.type,
      title: data.title,
      date: data.date,
    },
    summary: data.summarySentences.join(' '),
    keyPoints: data.keyPoints,
    entities: { organizations: data.organizations, people: data.people },
    amounts: data.amounts,
    dates: data.dates,
    keywords: data.keywords,
    warnings,
    meta: {
      schemaVersion: SCHEMA_VERSION,
      model: mock ? 'mock' : model,
      analyzedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      chunks: 1,
      ocrPages: request.pages.filter(({ source }) => source === 'ocr').map(({ page }) => page),
      truncated: request.truncated,
      usage: {
        ...usage,
        neurons: mock ? 0 : neuronsUsed(model, usage.inputTokens, usage.outputTokens),
      },
    },
  } satisfies AnalysisResult);
}
