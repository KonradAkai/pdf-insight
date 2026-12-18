import type { AiResponse } from '../../shared/schema/ai.ts';

/** A synthetic text of a scanned page for AI_MODE=mock. */
export const MOCK_SCAN = 'Załącznik nr 1. Protokół przekazania lokalu z 1 czerwca 2026 r.';

/** A synthetic answer for AI_MODE=mock. It lets us work on the UI without using neurons. */
export const MOCK_ANSWER: AiResponse = {
  language: 'pl',
  type: 'umowa',
  title: 'Umowa najmu lokalu biurowego nr 7/2026',
  date: '2026-05-04',
  summarySentences: [
    'Umowa dotyczy najmu lokalu biurowego o powierzchni 120 m² w Krakowie.',
    'Wynajmującym jest Alfa Nieruchomości sp. z o.o., a najemcą Beta Studio S.A.',
    'Czynsz wynosi 4 500,00 zł netto miesięcznie i jest płatny do 10. dnia miesiąca.',
    'Najem trwa od 1 czerwca 2026 r. do 31 maja 2028 r.',
  ],
  keyPoints: [
    'Okres najmu: 24 miesiące, od 1 czerwca 2026 r.',
    'Czynsz 4 500,00 zł netto miesięcznie',
    'Kaucja 9 000,00 zł płatna przed wydaniem lokalu',
    'Wypowiedzenie z zachowaniem 3-miesięcznego terminu',
  ],
  organizations: ['Alfa Nieruchomości sp. z o.o.', 'Beta Studio S.A.'],
  people: ['Jan Testowy', 'Maria Przykładowa'],
  amounts: [
    { value: 4500, currency: 'PLN', context: 'czynsz miesięczny netto' },
    { value: 9000, currency: 'PLN', context: 'kaucja' },
    { value: 120.5, currency: 'EUR', context: 'opłata roczna za miejsce parkingowe' },
  ],
  dates: [
    { date: '2026-05-04', context: 'zawarcie umowy' },
    { date: '2026-06-01', context: 'początek najmu' },
    { date: '2028-05-31', context: 'koniec najmu' },
  ],
  keywords: ['najem', 'lokal biurowy', 'czynsz', 'kaucja', 'wypowiedzenie'],
  suspiciousInstructions: [],
};
