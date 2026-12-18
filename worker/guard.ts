import type { z } from 'zod';
import type { Env } from './env.ts';
import { ApiError } from './errors.ts';

/** Checks that run before any work is done for a request. */

/** CF-Connecting-IP is set by Cloudflare, so a client cannot forge it. */
export async function enforceRateLimit(request: Request, env: Env): Promise<void> {
  const key = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const { success } = await env.RATE_LIMITER.limit({ key });
  if (!success) throw new ApiError('RATE_LIMITED');
}

/** Reads a JSON body of a limited size and validates its shape. */
export async function readBody<Schema extends z.ZodType>(
  request: Request,
  maxBytes: number,
  schema: Schema,
): Promise<z.output<Schema>> {
  const contentType = request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase();
  if (contentType !== 'application/json') throw new ApiError('INVALID_REQUEST');

  const parsed = schema.safeParse(parseJson(await readText(request, maxBytes)));
  if (!parsed.success) throw new ApiError('INVALID_REQUEST');
  return parsed.data;
}

/** Counts the bytes while reading, because the Content-Length header can be missing or false. */
async function readText(request: Request, maxBytes: number): Promise<string> {
  if (!request.body) throw new ApiError('INVALID_REQUEST');
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  for await (const chunk of request.body as ReadableStream<Uint8Array>) {
    bytes += chunk.byteLength;
    if (bytes > maxBytes) throw new ApiError('PAYLOAD_TOO_LARGE'); // leaving the loop stops the upload
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError('INVALID_REQUEST');
  }
}
