import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_OCR_BODY_BYTES, MAX_OCR_PAGE_CHARS } from '../shared/limits.ts';
import { errorResponseSchema, ocrResponseSchema } from '../shared/schema/api.ts';
import type { Env } from './env.ts';
import worker from './index.ts';
import { chatCompletion, fakeAi, post, testEnv } from './testing.ts';

const IMAGE = 'data:image/jpeg;base64,/9j/4AAQ';

const send = (env: Partial<Env>, body: unknown = { image: IMAGE }, headers = {}) =>
  worker.fetch(post('/api/ocr', body, headers), testEnv(env));

async function text(response: Response) {
  expect(response.status).toBe(200);
  return ocrResponseSchema.parse(await response.json()).text;
}

async function errorCode(response: Response) {
  return errorResponseSchema.parse(await response.json()).error.code;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('POST /api/ocr', () => {
  it('returns the text that the model reads from the image', async () => {
    const ai = fakeAi(chatCompletion('Protokół odbioru\nKoszt prac: 7 350,00 zł'));
    expect(await text(await send({ AI: ai.binding }))).toBe(
      'Protokół odbioru\nKoszt prac: 7 350,00 zł',
    );
    expect(JSON.stringify(ai.calls[0]?.inputs.messages)).toContain(IMAGE);
    expect(ai.calls[0]?.inputs).not.toHaveProperty('response_format'); // plain text, not JSON
  });

  it('cuts an answer that is longer than a page can be', async () => {
    const ai = fakeAi(chatCompletion('a'.repeat(MAX_OCR_PAGE_CHARS + 1)));
    expect(await text(await send({ AI: ai.binding }))).toHaveLength(MAX_OCR_PAGE_CHARS);
  });

  it.each([
    ['an address, which the model could try to open', 'https://example.com/scan.jpg'],
    ['another type of file', 'data:text/html;base64,PGgxPg=='],
    ['no image', undefined],
  ])('rejects %s', async (_, image) => {
    const ai = fakeAi();
    const response = await send({ AI: ai.binding }, { image });
    expect(response.status).toBe(400);
    expect(ai.calls).toHaveLength(0);
  });

  it('has the same protection as the analysis', async () => {
    const big = { image: IMAGE + 'A'.repeat(MAX_OCR_BODY_BYTES) };
    const limited = { limit: () => Promise.resolve({ success: false }) };
    expect(await errorCode(await send({}, undefined, { Origin: 'https://evil.example' }))).toBe(
      'ORIGIN_NOT_ALLOWED',
    );
    expect(await errorCode(await send({}, big))).toBe('PAYLOAD_TOO_LARGE');
    expect(await errorCode(await send({ RATE_LIMITER: limited }))).toBe('RATE_LIMITED');
  });

  it('reports an error of Workers AI', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const ai = fakeAi(new Error('3036: You have used up your daily free allocation'));
    expect(await errorCode(await send({ AI: ai.binding }))).toBe('AI_QUOTA_EXHAUSTED');
  });

  it('returns a synthetic text in mock mode', async () => {
    const ai = fakeAi();
    expect(await text(await send({ AI: ai.binding, AI_MODE: 'mock' }))).not.toBe('');
    expect(ai.calls).toHaveLength(0);
  });
});
