import type { AnalysisResult } from './result.ts';

/** A valid, fully synthetic result. Tests copy it and break one field at a time. */
export function validResult(): AnalysisResult {
  return {
    document: {
      fileName: 'umowa-najmu.pdf',
      pages: 3,
      language: 'pl',
      type: 'umowa',
      title: 'Umowa najmu lokalu',
      date: '2026-05-04',
    },
    summary:
      'Umowa dotyczy najmu lokalu biurowego. Wynajmującym jest Alfa sp. z o.o., a najemcą Beta S.A. Czynsz wynosi 4 500,00 zł miesięcznie.',
    keyPoints: ['Najem na 24 miesiące', 'Czynsz 4 500,00 zł', 'Kaucja 9 000,00 zł'],
    entities: { organizations: ['Alfa sp. z o.o.', 'Beta S.A.'], people: ['Jan Testowy'] },
    amounts: [{ value: 4500, currency: 'PLN', context: 'czynsz miesięczny netto' }],
    dates: [{ date: '2026-06-01', context: 'początek najmu' }],
    keywords: ['najem', 'lokal biurowy', 'czynsz'],
    warnings: [{ code: 'NO_TEXT_PAGES', message: 'Strona 3 nie zawiera tekstu.', pages: [3] }],
    meta: {
      schemaVersion: '1.0',
      model: 'mock',
      analyzedAt: '2026-05-05T10:00:00.000Z',
      durationMs: 1200,
      chunks: 1,
      ocrPages: [],
      truncated: false,
      usage: { calls: 1, inputTokens: 1000, outputTokens: 300, neurons: 17 },
    },
  };
}
