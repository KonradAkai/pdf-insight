import { describe, expect, it, vi } from 'vitest';
import { errorResponseSchema, healthResponseSchema } from '../shared/schema/api.ts';
import { MAX_ANALYZE_BODY_BYTES } from '../shared/limits.ts';
import worker from './index.ts';
import { analyzeBody, DEMO_ORIGIN, fakeAi, post, testEnv } from './testing.ts';

async function errorCode(response: Response): Promise<string> {
  return errorResponseSchema.parse(await response.json()).error.code;
}

describe('CORS', () => {
  const preflight = (origin: string) =>
    new Request('https://api.example/api/analyze', {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' },
    });

  it('answers the preflight of the demo page with its exact origin', async () => {
    const response = await worker.fetch(preflight(DEMO_ORIGIN), testEnv());
    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(DEMO_ORIGIN);
    expect(response.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type');
    expect(response.headers.get('Vary')).toBe('Origin');
  });

  it('rejects the preflight of any other page', async () => {
    const response = await worker.fetch(preflight('https://evil.example'), testEnv());
    expect(response.status).toBe(403);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it.each([
    ['another page', 'https://evil.example'],
    ['a page whose address only starts the same', `${DEMO_ORIGIN}.evil.example`],
    ['a sandboxed page', 'null'],
  ])('rejects a request from %s before spending neurons', async (_, origin) => {
    const ai = fakeAi();
    const request = post('/api/analyze', analyzeBody(), { Origin: origin });
    const response = await worker.fetch(request, testEnv({ AI: ai.binding }));
    expect(response.status).toBe(403);
    expect(await errorCode(response)).toBe('ORIGIN_NOT_ALLOWED');
    expect(ai.calls).toHaveLength(0);
  });

  it('rejects a request without an Origin header', async () => {
    const request = post('/api/analyze', analyzeBody());
    request.headers.delete('Origin');
    expect((await worker.fetch(request, testEnv())).status).toBe(403);
  });

  it('accepts every origin from the comma-separated list', async () => {
    const env = testEnv({ ALLOWED_ORIGINS: `http://localhost:5173, ${DEMO_ORIGIN}` });
    expect((await worker.fetch(preflight('http://localhost:5173'), env)).status).toBe(204);
    expect((await worker.fetch(preflight(DEMO_ORIGIN), env)).status).toBe(204);
  });

  it('lets the demo page read error responses', async () => {
    const response = await worker.fetch(post('/api/analyze', '{'), testEnv());
    expect(response.status).toBe(400);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(DEMO_ORIGIN);
  });
});

describe('GET /api/health', () => {
  it('reports the version, the model and the mode without an Origin header', async () => {
    const response = await worker.fetch(new Request('https://api.example/api/health'), testEnv());
    expect(response.status).toBe(200);
    expect(healthResponseSchema.parse(await response.json())).toEqual({
      status: 'ok',
      version: 'abc1234',
      model: '@cf/google/gemma-4-26b-a4b-it',
      mode: 'live',
    });
  });
});

describe('request guards', () => {
  it('limits requests by client address', async () => {
    const limit = vi.fn(() => Promise.resolve({ success: false }));
    const ai = fakeAi();
    const response = await worker.fetch(
      post('/api/analyze', analyzeBody(), { 'CF-Connecting-IP': '203.0.113.7' }),
      testEnv({ RATE_LIMITER: { limit }, AI: ai.binding }),
    );
    expect(limit).toHaveBeenCalledWith({ key: '203.0.113.7' });
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('60');
    expect(await errorCode(response)).toBe('RATE_LIMITED');
    expect(ai.calls).toHaveLength(0);
  });

  it('rejects a body that is not declared as JSON', async () => {
    const request = post('/api/analyze', analyzeBody(), { 'Content-Type': 'text/plain' });
    const response = await worker.fetch(request, testEnv());
    expect(response.status).toBe(400);
    expect(await errorCode(response)).toBe('INVALID_REQUEST');
  });

  it.each([
    ['broken JSON', '{"fileName":'],
    ['an empty body', ''],
    ['JSON of the wrong shape', '{"fileName":"umowa.pdf"}'],
  ])('rejects %s', async (_, body) => {
    const response = await worker.fetch(post('/api/analyze', body), testEnv());
    expect(response.status).toBe(400);
    expect(await errorCode(response)).toBe('INVALID_REQUEST');
  });

  it('counts the bytes it reads instead of trusting Content-Length', async () => {
    const request = post('/api/analyze', `"${'a'.repeat(MAX_ANALYZE_BODY_BYTES)}"`, {
      'Content-Length': '10',
    });
    const response = await worker.fetch(request, testEnv());
    expect(response.status).toBe(413);
    expect(await errorCode(response)).toBe('PAYLOAD_TOO_LARGE');
  });

  it.each([
    ['an unknown path', 'POST', '/api/unknown'],
    ['a wrong method', 'GET', '/api/analyze'],
  ])('answers 404 for %s', async (_, method, path) => {
    const request = new Request(`https://api.example${path}`, {
      method,
      headers: { Origin: DEMO_ORIGIN },
    });
    const response = await worker.fetch(request, testEnv());
    expect(response.status).toBe(404);
    expect(await errorCode(response)).toBe('NOT_FOUND');
  });

  it('adds security headers to every response', async () => {
    const response = await worker.fetch(new Request('https://api.example/api/health'), testEnv());
    expect(response.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
});
