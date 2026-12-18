import type { AiBinding, Env } from './env.ts';

/** Helpers for Worker tests: a fake environment and requests from the demo page. */

export const DEMO_ORIGIN = 'https://demo.example';

/** An AI binding that returns the given answers one by one. An Error in the list is thrown. */
export function fakeAi(...answers: unknown[]) {
  const calls: { model: string; inputs: Record<string, unknown>; signal: AbortSignal }[] = [];
  const binding: AiBinding = {
    run(model, inputs, { signal }) {
      calls.push({ model, inputs, signal });
      const answer = answers[calls.length - 1];
      return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
    },
  };
  return { binding, calls };
}

export function testEnv(overrides: Partial<Env> = {}): Env {
  return {
    AI: fakeAi().binding,
    RATE_LIMITER: { limit: () => Promise.resolve({ success: true }) },
    ALLOWED_ORIGINS: DEMO_ORIGIN,
    AI_MODE: 'live',
    AI_MODEL: '@cf/google/gemma-4-26b-a4b-it',
    VERSION: 'abc1234',
    ...overrides,
  };
}

export function post(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`https://api.example${path}`, {
    method: 'POST',
    headers: { Origin: DEMO_ORIGIN, 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

export function analyzeBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    fileName: 'umowa.pdf',
    pageCount: 2,
    pdfTitle: null,
    truncated: false,
    pages: [
      { page: 1, text: 'Umowa najmu zawarta 4 maja 2026 r.', source: 'text' },
      { page: 2, text: 'Czynsz wynosi 4 500,00 zł miesięcznie.', source: 'text' },
    ],
    pagesWithoutText: [],
    ...overrides,
  };
}

/** Correct answers of the model to analyzeBody(), in the order of the questions. */
export function aiAnswers(changes: Record<string, unknown> = {}): unknown[] {
  const description = {
    language: 'pl',
    type: 'umowa',
    title: 'Umowa najmu',
    date: '2026-05-04',
    summarySentences: ['Zdanie pierwsze.', 'Zdanie drugie.', 'Zdanie trzecie.'],
    keyPoints: ['Punkt 1', 'Punkt 2', 'Punkt 3'],
    organizations: ['Alfa sp. z o.o.'],
    people: ['Jan Testowy'],
    keywords: ['najem', 'czynsz', 'lokal'],
  };
  const values = {
    amounts: [{ value: 4500, currency: 'PLN', context: 'czynsz' }],
    dates: [{ date: '2026-05-04', context: 'zawarcie umowy' }],
    suspiciousInstructions: [],
  };
  return [
    chatCompletion({ ...description, ...changes }),
    chatCompletion({ ...values, ...changes }),
  ];
}

/** The response format of Gemma on Workers AI. */
export function chatCompletion(answer: unknown): unknown {
  const content = typeof answer === 'string' ? answer : JSON.stringify(answer);
  return {
    choices: [{ message: { role: 'assistant', content }, finish_reason: 'stop' }],
    usage: { prompt_tokens: 100, completion_tokens: 50, neurons: 2.27 },
  };
}
