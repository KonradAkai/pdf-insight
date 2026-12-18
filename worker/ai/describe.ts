import { mergeParts } from '../../shared/analysis/merge.ts';
import { aiResponseSchema, overviewSchema, type AiResponse } from '../../shared/schema/ai.ts';
import type { AnalyzeRequest, PageText } from '../../shared/schema/api.ts';
import type { Env } from '../env.ts';
import { buildMessages, overviewMessages } from './prompt.ts';
import { addUsage, askModel, type ModelAnswer } from './run.ts';

/**
 * Asks the model about the whole document. The parts of a long document are read at the same
 * time, then one short call joins their summaries. If any call fails, the whole analysis fails:
 * a result with a missing part would look complete, but it would not be.
 */
export async function describeDocument(
  env: Env,
  model: string,
  request: AnalyzeRequest,
  parts: PageText[][],
): Promise<ModelAnswer<AiResponse>> {
  const answers = await Promise.all(
    parts.map((pages, index) => {
      const part = { number: index + 1, count: parts.length };
      const messages = buildMessages({ ...request, pages }, { part });
      return askModel(env, model, messages, aiResponseSchema);
    }),
  );
  const [only] = answers;
  if (only && answers.length === 1) return only;

  const partial = answers.map(({ data }) => data);
  const overview = await askModel(env, model, overviewMessages(partial), overviewSchema);
  return {
    data: mergeParts(partial, overview.data),
    usage: answers.map(({ usage }) => usage).reduce(addUsage, overview.usage),
  };
}
