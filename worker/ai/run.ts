import { z } from 'zod';
import type { Env } from '../env.ts';
import { ApiError } from '../errors.ts';
import { getModel } from './models.ts';
import { parseAnswer } from './parse.ts';
import { repairMessages, type ChatMessage } from './prompt.ts';

/** What all calls made for one request have in common. The signal is their time limit. */
export interface CallOptions {
  env: Env;
  model: string;
  signal: AbortSignal;
}

/** The daily free limit is counted in neurons, so every result says how many it used. */
export interface AiUsage {
  calls: number;
  inputTokens: number;
  outputTokens: number;
  neurons: number;
}

export function addUsage(first: AiUsage, second: AiUsage): AiUsage {
  return {
    calls: first.calls + second.calls,
    inputTokens: first.inputTokens + second.inputTokens,
    outputTokens: first.outputTokens + second.outputTokens,
    neurons: first.neurons + second.neurons,
  };
}

export interface ModelAnswer<Answer> {
  data: Answer;
  usage: AiUsage;
}

/** Asks the model, validates the answer and, when it is invalid, asks exactly once more. */
export async function askModel<Answer>(
  options: CallOptions,
  messages: ChatMessage[],
  schema: z.ZodType<Answer>,
): Promise<ModelAnswer<Answer>> {
  const ask = (messages: ChatMessage[]) =>
    callModel(options, { messages, ...getModel(options.model).jsonParams });

  const first = await ask(messages);
  const answer = parseAnswer(first.text, schema);
  if (answer.ok) return { data: answer.data, usage: first.usage };

  const repair = repairMessages(first.text, answer.errors);
  const second = await ask([...messages, ...repair]);
  const repaired = parseAnswer(second.text, schema);
  if (!repaired.ok) throw new ApiError('AI_INVALID_OUTPUT');
  return { data: repaired.data, usage: addUsage(first.usage, second.usage) };
}

/** Workers AI answers in the OpenAI chat format or, for older models, with a "response" field. */
const rawAnswerSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).optional(),
  response: z.unknown().optional(),
  usage: z
    .object({
      prompt_tokens: z.number(),
      completion_tokens: z.number(),
      neurons: z.number(),
    })
    .catch({ prompt_tokens: 0, completion_tokens: 0, neurons: 0 }), // the result matters more
});

/** One call of the model. An error of Workers AI becomes an ApiError. */
export async function callModel(
  { env, model, signal }: CallOptions,
  inputs: Record<string, unknown>,
): Promise<{ text: string; usage: AiUsage }> {
  const params = { temperature: 0, ...getModel(model).params, ...inputs };
  let raw: unknown;
  try {
    raw = await env.AI.run(model, params, { signal });
  } catch (error) {
    throw toApiError(error);
  }

  const { choices, response, usage } = rawAnswerSchema.parse(raw);
  const content = choices?.[0]?.message.content ?? response ?? '';
  return {
    text: typeof content === 'string' ? content : JSON.stringify(content),
    usage: {
      calls: 1,
      inputTokens: usage.prompt_tokens,
      outputTokens: usage.completion_tokens,
      neurons: usage.neurons,
    },
  };
}

/**
 * Error codes: https://developers.cloudflare.com/workers-ai/platform/errors/
 * 4006 is not listed there, but other users got it instead of 3036 for the used up daily limit.
 */
function toApiError(cause: unknown): ApiError {
  const { name, message } = cause instanceof Error ? cause : new Error(String(cause));
  if (name === 'TimeoutError' || /\b3007\b/.test(message)) {
    return new ApiError('AI_TIMEOUT', { cause });
  }
  if (/\b(?:3036|4006)\b/.test(message)) return new ApiError('AI_QUOTA_EXHAUSTED', { cause });
  if (/\b3040\b/.test(message)) return new ApiError('AI_BUSY', { cause });
  return new ApiError('INTERNAL', { cause });
}
