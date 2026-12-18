import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnalyzeRequest } from '../../shared/schema/api.ts';
import { validResult } from '../../shared/schema/fixtures.ts';
import { requestAnalysis, requestOcr } from './client.ts';

const REQUEST: AnalyzeRequest = {
  fileName: 'umowa.pdf',
  pageCount: 1,
  pdfTitle: null,
  truncated: false,
  pages: [{ page: 1, text: 'Umowa najmu', source: 'text' }],
  pagesWithoutText: [],
};

const analyze = (signal = new AbortController().signal) => requestAnalysis(REQUEST, signal);

function answerWith(body: unknown, status = 200) {
  const response = new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('requestAnalysis', () => {
  it('sends the text as JSON and returns a validated result', async () => {
    const fetchMock = answerWith(validResult());
    await expect(analyze()).resolves.toEqual(validResult());
    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toMatch(/\/api\/analyze$/);
    expect(options).toMatchObject({ method: 'POST', body: JSON.stringify(REQUEST) });
  });

  it('reports the error code of the API', async () => {
    answerWith({ error: { code: 'AI_QUOTA_EXHAUSTED', message: 'Daily AI quota exhausted' } }, 503);
    await expect(analyze()).rejects.toMatchObject({ code: 'AI_QUOTA_EXHAUSTED' });
  });

  it.each([
    ['an error page that is not JSON', '<h1>Error 1102</h1>', 503, 'INTERNAL'],
    ['a result that does not match the schema', { ...validResult(), summary: 5 }, 200],
    ['a page that is not JSON', '<html></html>', 200],
  ])('rejects %s', async (_name, body, status, code = 'RESPONSE_INVALID') => {
    answerWith(body, status);
    await expect(analyze()).rejects.toMatchObject({ code });
  });

  it('works in Safari before 17.4, which cannot join two signals', async () => {
    vi.stubGlobal('AbortSignal', {}); // no AbortSignal.any
    answerWith(validResult());
    await expect(analyze()).resolves.toEqual(validResult());
  });

  it.each([
    ['no connection', new TypeError('Failed to fetch'), 'NETWORK'],
    ['no answer in time', new DOMException('Timed out', 'TimeoutError'), 'AI_TIMEOUT'],
  ])('reports %s', async (_name, error, code) => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(error);
    await expect(analyze()).rejects.toMatchObject({ code });
  });
});

describe('requestOcr', () => {
  it('sends the image and returns its text', async () => {
    const fetchMock = answerWith({ text: 'Treść skanu' });
    const image = 'data:image/jpeg;base64,AAAA';
    await expect(requestOcr(image, new AbortController().signal)).resolves.toBe('Treść skanu');
    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toMatch(/\/api\/ocr$/);
    expect(options?.body).toBe(JSON.stringify({ image }));
  });
});
