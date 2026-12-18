import { z } from 'zod';
import {
  KEY_POINTS,
  MAX_AMOUNTS,
  MAX_DATES,
  MAX_ENTITIES,
  MAX_KEYWORDS,
  MAX_SUSPICIOUS_INSTRUCTIONS,
  SUMMARY_SENTENCES,
} from '../limits.ts';
import { parseDate } from '../text/dates.ts';
import { normalizeCurrency, parseAmount } from '../text/numbers.ts';
import { DOCUMENT_TYPES, languageSchema } from './result.ts';

/**
 * The JSON object we ask the model for: tolerant about form, strict about content.
 * Small slips ("zł" instead of "PLN", a number given as text) are repaired here.
 * A missing field or a wrong number of sentences fails validation and triggers the single retry.
 */

const text = z.string().trim().min(1);

const amount = z.object({
  value: z
    .union([z.number(), z.string()])
    .transform((value) => (typeof value === 'number' ? value : parseAmount(value)))
    .pipe(z.number()),
  currency: z.string().transform(normalizeCurrency).pipe(z.string()),
  context: z.string().trim(),
});

const datedEvent = z.object({
  date: z.string().transform(parseDate).pipe(z.string()),
  context: z.string().trim(),
});

/** One unreadable item is dropped instead of failing the whole response. null means "none found". */
function listOf<Item extends z.ZodType>(item: Item, max: number) {
  return z
    .array(z.unknown())
    .nullable()
    .transform((candidates) =>
      (candidates ?? [])
        .flatMap((candidate) => {
          const parsed = item.safeParse(candidate);
          return parsed.success ? [parsed.data] : [];
        })
        .slice(0, max),
    );
}

export const aiResponseSchema = z.object({
  language: z
    .string()
    .transform((code) => code.trim().toLowerCase().split('-')[0]) // "pl-PL" -> "pl"
    .pipe(languageSchema),
  type: z
    .string()
    .transform((type) => type.trim().toLowerCase())
    .pipe(z.enum(DOCUMENT_TYPES)),
  title: z
    .string()
    .nullable()
    .transform((title) => title?.trim() || null),
  date: z
    .string()
    .nullable()
    .transform((date) => (date === null ? null : parseDate(date))),
  summarySentences: z.array(text).min(SUMMARY_SENTENCES.min).max(SUMMARY_SENTENCES.max),
  keyPoints: listOf(text, KEY_POINTS.max).pipe(z.array(text).min(KEY_POINTS.min)),
  organizations: listOf(text, MAX_ENTITIES),
  people: listOf(text, MAX_ENTITIES),
  amounts: listOf(amount, MAX_AMOUNTS),
  dates: listOf(datedEvent, MAX_DATES),
  keywords: listOf(text, MAX_KEYWORDS),
  suspiciousInstructions: listOf(text, MAX_SUSPICIOUS_INSTRUCTIONS).default([]),
});

export type AiResponse = z.infer<typeof aiResponseSchema>;

/** A long document is read in parts. The last call sees only their summaries and returns this. */
export const overviewSchema = aiResponseSchema.pick({
  language: true,
  type: true,
  title: true,
  date: true,
  summarySentences: true,
  keyPoints: true,
  keywords: true,
});

export type Overview = z.infer<typeof overviewSchema>;
