import type { ApiErrorCode, ErrorResponse } from '../shared/schema/api.ts';
import { json } from './http.ts';

interface ErrorInfo {
  status: number;
  message: string;
  retryAfterSeconds?: number;
}

const ERRORS: Record<ApiErrorCode, ErrorInfo> = {
  ORIGIN_NOT_ALLOWED: { status: 403, message: 'Origin not allowed' },
  NOT_FOUND: { status: 404, message: 'No such endpoint' },
  RATE_LIMITED: { status: 429, message: 'Too many requests', retryAfterSeconds: 60 },
  PAYLOAD_TOO_LARGE: { status: 413, message: 'Request body too large' },
  INVALID_REQUEST: { status: 400, message: 'Invalid request' },
  AI_QUOTA_EXHAUSTED: { status: 503, message: 'Daily AI quota exhausted' },
  AI_BUSY: { status: 503, message: 'AI model temporarily overloaded', retryAfterSeconds: 10 },
  AI_TIMEOUT: { status: 504, message: 'AI model did not answer in time' },
  AI_INVALID_OUTPUT: { status: 502, message: 'AI model returned an invalid result' },
  INTERNAL: { status: 500, message: 'Internal error' },
};

/** An error the client may see: a code and a fixed message, never internal details. */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, options?: ErrorOptions) {
    super(ERRORS[code].message, options);
    this.code = code;
  }
}

/** Any other error becomes INTERNAL, so its message never leaves the Worker. */
export function errorResponse(error: unknown): Response {
  const code = error instanceof ApiError ? error.code : 'INTERNAL';
  const { status, message, retryAfterSeconds } = ERRORS[code];
  const response = json({ error: { code, message } } satisfies ErrorResponse, status);
  if (retryAfterSeconds) response.headers.set('Retry-After', String(retryAfterSeconds));
  return response;
}

/** Logs failures on our side: codes and time only, never the text of the document. */
export function logServerError(error: unknown, durationMs: number): void {
  const code = error instanceof ApiError ? error.code : 'INTERNAL';
  if (ERRORS[code].status < 500) return;

  const cause = error instanceof ApiError ? error.cause : error;
  const aiErrorCode = cause instanceof Error ? /\b\d{4}\b/.exec(cause.message)?.[0] : undefined;
  const causeName = cause instanceof Error ? cause.name : undefined;
  console.error(JSON.stringify({ code, causeName, aiErrorCode, durationMs }));
}
