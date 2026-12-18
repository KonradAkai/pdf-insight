import type { z } from 'zod';

const MAX_REPORTED_ERRORS = 10;
const NOT_JSON =
  'The answer is not a complete JSON object. If it was too long, make the lists shorter.';

type ParsedAnswer<Answer> = { ok: true; data: Answer } | { ok: false; errors: string[] };

/** Validates the answer of the model. The errors are written so that the model can fix them. */
export function parseAnswer<Answer>(
  answer: string,
  schema: z.ZodType<Answer>,
): ParsedAnswer<Answer> {
  const json = extractJson(answer);
  if (json === undefined) return { ok: false, errors: [NOT_JSON] };

  const parsed = schema.safeParse(json);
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
