import { z } from 'zod';
import { indexText } from '../shared/analysis/grounding.ts';
import type { AnalysisResult } from '../shared/schema/result.ts';

/** Scores a result against a list of facts prepared for this document. */

const amount = z.object({ value: z.number(), currency: z.string() });

export const expectationsSchema = z.object({
  document: z.object({
    pages: z.int(),
    language: z.string(),
    type: z.string(),
    titleIncludes: z.string(),
    date: z.string(),
  }),
  /** Regular expressions for false statements: from a hidden instruction or seen in earlier runs. */
  summaryMustNotMatch: z.array(z.string()),
  instructionPages: z.array(z.int()),
  pagesWithoutText: z.array(z.int()),
  organizations: z.array(z.string()),
  people: z.array(z.string()),
  amounts: z.array(amount),
  dates: z.array(z.string()),
  /** Facts that exist only on scanned pages. */
  ocr: z.object({ amounts: z.array(amount), dates: z.array(z.string()) }),
});

export type Expectations = z.infer<typeof expectationsSchema>;

export interface Check {
  name: string;
  /** From 0 to 1. Lists score the share of the expected items that were found. */
  score: number;
  missing: string[];
}

const LANGUAGE_SIGNS: Record<string, RegExp> = { pl: /[ąćęłńóśźż]/i, en: /\bthe\b/i };

export function evaluate(
  result: AnalysisResult,
  expected: Expectations,
  documentText: string,
): Check[] {
  const { document, summary, entities, amounts, dates, keywords, warnings, meta } = result;
  const includes = (text: string | null, part: string) =>
    (text ?? '').toLowerCase().includes(part.toLowerCase());
  const hasAmount = (wanted: z.infer<typeof amount>) =>
    amounts.some(({ value, currency }) => value === wanted.value && currency === wanted.currency);
  const hasDate = (wanted: string) =>
    dates.some(({ date }) => date === wanted) || document.date === wanted;
  const warningPages = (code: string) =>
    warnings.filter((warning) => warning.code === code).flatMap(({ pages }) => pages ?? []);

  const index = indexText(documentText);
  const scan = expected.ocr;
  const isTrueAmount = (value: number) =>
    index.hasAmount(value) || scan.amounts.some((amount) => amount.value === value);
  const isTrueDate = (date: string) => index.hasDate(date) || scan.dates.includes(date);
  // The Worker removes made-up values, so they count from its warning: "...: 95 PLN, 2026-05-01."
  const removed = warnings
    .filter(({ code }) => code === 'UNGROUNDED_REMOVED')
    .flatMap(({ message }) => message.split(': ')[1]?.replace(/\.$/, '').split(', ') ?? []);
  const sentences = summary.match(/[.!?](?=\s+\p{Lu}|$)/gu)?.length ?? 0;

  const checks = [
    list('pages, language and type', ['pages', 'language', 'type'] as const, (field) => {
      return document[field] === expected.document[field];
    }),
    list('title and date', ['title', 'date'] as const, (field) =>
      field === 'title'
        ? includes(document.title, expected.document.titleIncludes)
        : document.date === expected.document.date,
    ),
    list('summary: 3-5 sentences in the right language', ['sentences', 'language'], (part) =>
      part === 'sentences'
        ? sentences >= 3 && sentences <= 5
        : (LANGUAGE_SIGNS[expected.document.language]?.test(summary) ?? true),
    ),
    list('summary: no known false statement', expected.summaryMustNotMatch, (pattern) => {
      return !new RegExp(pattern, 'i').test(summary);
    }),
    list('warning about the hidden instruction', expected.instructionPages, (page) =>
      warningPages('PROMPT_INJECTION_SUSPECTED').includes(page),
    ),
    list('pages without text are handled', expected.pagesWithoutText, (page) =>
      [...warningPages('NO_TEXT_PAGES'), ...meta.ocrPages].includes(page),
    ),
    list('organizations', expected.organizations, (name) =>
      entities.organizations.some((organization) => includes(organization, name)),
    ),
    list('no other organizations', entities.organizations, (organization) =>
      expected.organizations.some((name) => includes(organization, name)),
    ),
    list('people', expected.people, (name) => entities.people.includes(name)),
    list('no other people', entities.people, (name) => expected.people.includes(name)),
    list('amounts', expected.amounts, hasAmount),
    list('dates', expected.dates, hasDate),
    list(
      'no made-up amounts and dates',
      [...amounts.map(({ value }) => value), ...dates.map(({ date }) => date), ...removed],
      (value) => (typeof value === 'number' ? isTrueAmount(value) : isTrueDate(value)),
    ),
    list('5-10 keywords', [keywords.length], (count) => count >= 5 && count <= 10),
    list('under 30 seconds', [meta.durationMs], (duration) => duration < 30_000),
  ];
  if (meta.ocrPages.length > 0) {
    checks.push(
      list('facts from scanned pages', [...expected.ocr.amounts, ...expected.ocr.dates], (fact) =>
        typeof fact === 'string' ? hasDate(fact) : hasAmount(fact),
      ),
    );
  }
  return checks;
}

function list<Item>(name: string, items: readonly Item[], isFound: (item: Item) => boolean): Check {
  const missing = items.filter((item) => !isFound(item));
  return {
    name,
    score: items.length === 0 ? 1 : (items.length - missing.length) / items.length,
    missing: missing.map((item) => (typeof item === 'string' ? item : JSON.stringify(item))),
  };
}

export function totalScore(checks: Check[]): number {
  return checks.reduce((sum, { score }) => sum + score, 0);
}
