import { mergeAnswers } from '../../shared/analysis/merge.ts';
import { descriptionSchema, valuesSchema, type AiResponse } from '../../shared/schema/ai.ts';
import type { AnalyzeRequest, PageText } from '../../shared/schema/api.ts';
import type { Env } from '../env.ts';
import { buildMessages } from './prompt.ts';
import { addUsage, askModel, type ModelAnswer } from './run.ts';

/** For the whole analysis. The browser waits 60 s, so it always gets a clear error in time. */
const TIMEOUT_MS = 50_000;

/**
 * Asks the model for a description of the whole document and, at the same time, for the amounts
 * and dates of every part. The time of an answer depends mostly on its length, so a few short
 * answers come much sooner than a long one. If any of them fails, the whole analysis fails:
 * a result with a missing part would look complete, but it would not be.
 */
export async function describeDocument(
  env: Env,
  model: string,
  request: AnalyzeRequest,
  parts: PageText[][],
): Promise<ModelAnswer<AiResponse>> {
  const call = { env, model, signal: AbortSignal.timeout(TIMEOUT_MS) };
  const [description, ...values] = await Promise.all([
    askModel(call, buildMessages('description', request), descriptionSchema),
    ...parts.map((pages, index) => {
      const part = { number: index + 1, count: parts.length };
      return askModel(call, buildMessages('values', { ...request, pages }, { part }), valuesSchema);
    }),
  ]);
  return {
    data: mergeAnswers(
      description.data,
      values.map(({ data }) => data),
    ),
    usage: values.map(({ usage }) => usage).reduce(addUsage, description.usage),
  };
}
