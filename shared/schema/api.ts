import { z } from 'zod';
import {
  MAX_FILE_NAME_CHARS,
  MAX_PAGE_CHARS,
  MAX_PDF_TITLE_CHARS,
  MAX_READ_PAGES,
  MAX_TEXT_CHARS,
} from '../limits.ts';

/** The contract between the browser and the Worker. The success body is in result.ts. */

const pageNumber = z.int().min(1);

const pageTextSchema = z.object({
  page: pageNumber,
  text: z.string().max(MAX_PAGE_CHARS),
  source: z.enum(['text', 'ocr']),
});

export const analyzeRequestSchema = z
  .object({
    fileName: z.string().trim().min(1).max(MAX_FILE_NAME_CHARS),
    pageCount: pageNumber,
    pdfTitle: z.string().max(MAX_PDF_TITLE_CHARS).nullable(),
    truncated: z.boolean(),
    pages: z.array(pageTextSchema).max(MAX_READ_PAGES),
    pagesWithoutText: z.array(pageNumber).max(MAX_READ_PAGES),
  })
  .refine(({ pages }) => pages.some(({ text }) => text.trim() !== ''), 'No text to analyze')
  .refine(
    ({ pages }) => pages.reduce((sum, { text }) => sum + text.length, 0) <= MAX_TEXT_CHARS,
    'Too much text',
  )
  .refine(({ pageCount, pages, pagesWithoutText }) => {
    const numbers = [...pages.map(({ page }) => page), ...pagesWithoutText];
    return new Set(numbers).size === numbers.length && numbers.every((page) => page <= pageCount);
  }, 'Page numbers must be unique and inside the document');

/** One scanned page. Only an embedded image is allowed, so the model never opens an address. */
export const ocrRequestSchema = z.object({
  image: z.string().startsWith('data:image/jpeg;base64,'),
});

export const ocrResponseSchema = z.object({ text: z.string() });

export const API_ERROR_CODES = [
  'ORIGIN_NOT_ALLOWED',
  'NOT_FOUND',
  'RATE_LIMITED',
  'PAYLOAD_TOO_LARGE',
  'INVALID_REQUEST',
  'AI_QUOTA_EXHAUSTED',
  'AI_BUSY',
  'AI_TIMEOUT',
  'AI_INVALID_OUTPUT',
  'INTERNAL',
] as const;

export const errorResponseSchema = z.object({
  error: z.object({ code: z.enum(API_ERROR_CODES), message: z.string() }),
});

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  version: z.string(),
  model: z.string(),
  mode: z.enum(['live', 'mock']),
});

export type PageText = z.infer<typeof pageTextSchema>;
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];
export type OcrResponse = z.infer<typeof ocrResponseSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
