import { z } from 'zod';
import { KEY_POINTS } from '../limits.ts';

/**
 * The public result: what the API returns, the UI shows and the user downloads.
 * The Worker validates it before sending and the browser validates it again before rendering.
 */

export const SCHEMA_VERSION = '1.0';

export const DOCUMENT_TYPES = ['faktura', 'umowa', 'oferta', 'raport', 'inne'] as const;

export const WARNING_CODES = [
  'NO_TEXT_PAGES',
  'OCR_USED',
  'PROMPT_INJECTION_SUSPECTED',
  'TRUNCATED',
  'UNGROUNDED_REMOVED',
] as const;

const text = z.string().trim().min(1);
const pageNumber = z.int().min(1);
const count = z.int().nonnegative();

/** YYYY-MM-DD. Zod also checks the calendar, so 2026-02-30 is rejected. */
export const isoDateSchema = z.iso.date();

export const languageSchema = z.string().regex(/^[a-z]{2}$/, 'Expected an ISO 639-1 code');
export const currencySchema = z.string().regex(/^[A-Z]{3}$/, 'Expected an ISO 4217 code');

export const amountSchema = z.object({
  value: z.number(),
  currency: currencySchema,
  context: z.string(),
});

export const datedEventSchema = z.object({
  date: isoDateSchema,
  context: z.string(),
});

export const warningSchema = z.object({
  code: z.enum(WARNING_CODES),
  message: text,
  pages: z.array(pageNumber).optional(),
  /** Fragments of the document that caused the warning. */
  quotes: z.array(text).optional(),
});

export const analysisResultSchema = z.object({
  document: z.object({
    fileName: text,
    pages: pageNumber,
    language: languageSchema,
    type: z.enum(DOCUMENT_TYPES),
    title: text.nullable(),
    date: isoDateSchema.nullable(),
  }),
  summary: text,
  keyPoints: z.array(text).min(KEY_POINTS.min).max(KEY_POINTS.max),
  entities: z.object({
    organizations: z.array(text),
    people: z.array(text),
  }),
  amounts: z.array(amountSchema),
  dates: z.array(datedEventSchema),
  keywords: z.array(text),

  // Additions to the required structure.
  warnings: z.array(warningSchema),
  meta: z.object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    model: text,
    analyzedAt: z.iso.datetime(),
    durationMs: count,
    chunks: pageNumber,
    ocrPages: z.array(pageNumber),
    truncated: z.boolean(),
    usage: z.object({
      calls: count,
      inputTokens: count,
      outputTokens: count,
      neurons: z.number().nonnegative(),
    }),
  }),
});

export type AnalysisResult = z.infer<typeof analysisResultSchema>;
export type Amount = z.infer<typeof amountSchema>;
export type DatedEvent = z.infer<typeof datedEventSchema>;
export type Warning = z.infer<typeof warningSchema>;
export type WarningCode = Warning['code'];
export type DocumentType = AnalysisResult['document']['type'];
