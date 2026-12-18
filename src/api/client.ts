import {
  errorResponseSchema,
  healthResponseSchema,
  type AnalyzeRequest,
} from '../../shared/schema/api.ts';
import { analysisResultSchema, type AnalysisResult } from '../../shared/schema/result.ts';
import { AppError } from './errors.ts';

const API_URL = import.meta.env.VITE_API_URL;

/** The Worker has its own, shorter limits. This one is for a lost connection. */
const TIMEOUT_MS = 60_000;

/** Sends the text of a document and returns a result that matches the schema, or an AppError. */
export async function requestAnalysis(
  request: AnalyzeRequest,
  signal: AbortSignal,
): Promise<AnalysisResult> {
  const { ok, body } = await post('/api/analyze', request, signal);
  if (!ok) {
    const error = errorResponseSchema.safeParse(body);
    throw new AppError(error.success ? error.data.error.code : 'INTERNAL');
  }
  const result = analysisResultSchema.safeParse(body);
  if (!result.success) throw new AppError('RESPONSE_INVALID');
  return result.data;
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

async function post(path: string, data: unknown, signal: AbortSignal) {
  try {
    const response = await fetch(API_URL + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
    const text = await response.text();
    return { ok: response.ok, body: parseJson(text) };
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    throw new AppError(timedOut ? 'AI_TIMEOUT' : 'NETWORK', { cause: error });
  }
}

/** undefined stands for a body that is not JSON. It never matches a schema. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
