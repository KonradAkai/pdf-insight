import { MAX_ANALYZE_BODY_BYTES, MAX_OCR_BODY_BYTES } from '../shared/limits.ts';
import {
  analyzeRequestSchema,
  ocrRequestSchema,
  type HealthResponse,
} from '../shared/schema/api.ts';
import { analyze } from './analyze.ts';
import { corsHeaders } from './cors.ts';
import type { Env } from './env.ts';
import { ApiError, errorResponse, logServerError } from './errors.ts';
import { enforceRateLimit, readBody } from './guard.ts';
import { json } from './http.ts';
import { readScan } from './ocr.ts';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const startedAt = Date.now();
    const cors = corsHeaders(request, env);
    const response = await route(request, env, cors !== null).catch((error: unknown) => {
      logServerError(error, Date.now() - startedAt);
      return errorResponse(error);
    });
    // Errors get the CORS headers too, otherwise the page could not read their code.
    for (const [name, value] of Object.entries(cors ?? {})) response.headers.set(name, value);
    return response;
  },
};

async function route(request: Request, env: Env, originAllowed: boolean): Promise<Response> {
  const endpoint = `${request.method} ${new URL(request.url).pathname}`;

  // Public: it costs nothing and shows which version is deployed.
  if (endpoint === 'GET /api/health') return json(health(env));

  if (!originAllowed) throw new ApiError('ORIGIN_NOT_ALLOWED');
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 });

  if (endpoint === 'POST /api/analyze') {
    await enforceRateLimit(request, env);
    const document = await readBody(request, MAX_ANALYZE_BODY_BYTES, analyzeRequestSchema);
    return json(await analyze(document, chooseModel(request, env), env));
  }

  if (endpoint === 'POST /api/ocr') {
    await enforceRateLimit(request, env);
    const { image } = await readBody(request, MAX_OCR_BODY_BYTES, ocrRequestSchema);
    return json(await readScan(image, env));
  }

  throw new ApiError('NOT_FOUND');
}

function health(env: Env): HealthResponse {
  return {
    status: 'ok',
    version: env.VERSION ?? 'dev',
    model: env.AI_MODEL,
    mode: env.AI_MODE === 'mock' ? 'mock' : 'live',
  };
}

/** In production the server decides. Only the local benchmark may ask for another model. */
function chooseModel(request: Request, env: Env): string {
  const requested = env.ALLOW_MODEL_OVERRIDE === 'true' ? request.headers.get('X-Model') : null;
  return requested ?? env.AI_MODEL;
}
