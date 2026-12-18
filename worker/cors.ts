import type { Env } from './env.ts';

/**
 * CORS headers for a page from ALLOWED_ORIGINS, or null for any other origin.
 * This keeps other websites from using our API. It is not authentication: curl can send any Origin.
 */
export function corsHeaders(request: Request, env: Env): Record<string, string> | null {
  const origin = request.headers.get('Origin');
  const allowed = env.ALLOWED_ORIGINS.split(',').map((item) => item.trim());
  if (!origin || !allowed.includes(origin)) return null;

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
