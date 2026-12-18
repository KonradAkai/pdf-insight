import {
  errorResponseSchema,
  healthResponseSchema,
  ocrResponseSchema,
  type AnalyzeRequest,
} from '../../shared/schema/api.ts';
import { analysisResultSchema, type AnalysisResult } from '../../shared/schema/result.ts';
import type { z } from 'zod';
import { AppError } from './errors.ts';

const API_URL = import.meta.env.VITE_API_URL;

/** The Worker has its own, shorter limits. This one is for a lost connection. */
const TIMEOUT_MS = 60_000;

/** Sends the text of a document and returns a result that matches the schema, or an AppError. */
export function requestAnalysis(
  request: AnalyzeRequest,
  signal: AbortSignal,
): Promise<AnalysisResult> {
  return call('/api/analyze', request, analysisResultSchema, signal);
}

/** Sends an image of a scanned page and returns its text. */
export async function requestOcr(image: string, signal: AbortSignal): Promise<string> {
  const { text } = await call('/api/ocr', { image }, ocrResponseSchema, signal);
  return text;
}

/** Returns the deployed version of the API, or null when it does not answer. */
export async function fetchApiVersion(): Promise<string | null> {
  try {
    const response = await fetch(`${API_URL}/api/health`);
    return healthResponseSchema.parse(await response.json()).version;
  } catch {
    return null;
  }
}

/** Every answer is checked: an error has a known code, a success matches the schema. */
async function call<Answer>(
  path: string,
  data: unknown,
  schema: z.ZodType<Answer>,
  signal: AbortSignal,
): Promise<Answer> {
  const { ok, body } = await post(path, data, signal);
  if (!ok) {
    const error = errorResponseSchema.safeParse(body);
    throw new AppError(error.success ? error.data.error.code : 'INTERNAL');
  }
  const answer = schema.safeParse(body);
  if (!answer.success) throw new AppError('RESPONSE_INVALID');
  return answer.data;
}

async function post(path: string, data: unknown, signal: AbortSignal) {
  try {
    const response = await fetch(API_URL + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: withTimeout(signal),
    });
    const text = await response.text();
    return { ok: response.ok, body: parseJson(text) };
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    throw new AppError(timedOut ? 'AI_TIMEOUT' : 'NETWORK', { cause: error });
  }
}

/** Safari before 17.4 cannot join two signals. There only the user can stop a request. */
function withTimeout(signal: AbortSignal): AbortSignal {
  if (!('any' in AbortSignal)) return signal;
  return AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]);
}

/** undefined stands for a body that is not JSON. It never matches a schema. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
