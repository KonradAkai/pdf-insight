import { aiResponseSchema, type AiResponse } from '../../shared/schema/ai.ts';

const MAX_REPORTED_ERRORS = 10;

type ParsedAnswer = { ok: true; data: AiResponse } | { ok: false; errors: string[] };

/** Validates the answer of the model. The errors are written so that the model can fix them. */
export function parseAnswer(answer: string): ParsedAnswer {
  const json = extractJson(answer);
  if (json === undefined)
    return { ok: false, errors: ['The answer is not a complete JSON object'] };

  const parsed = aiResponseSchema.safeParse(json);
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors = parsed.error.issues
    .slice(0, MAX_REPORTED_ERRORS)
    .map(({ path, message }) => `${path.join('.')}: ${message}`);
  return { ok: false, errors };
}

/** Models like to add a code fence or a sentence around the object, so we cut the object out. */
export function extractJson(answer: string): unknown {
  const start = answer.indexOf('{');
  const end = answer.lastIndexOf('}');
  if (start === -1 || end < start) return undefined;
  try {
    return JSON.parse(answer.slice(start, end + 1));
  } catch {
    return undefined;
  }
}
