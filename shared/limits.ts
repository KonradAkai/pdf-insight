/** Every limit of the app in one place. The browser and the Worker import the same values. */

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Required by the brief: 3-5 summary sentences and 3-7 key points. */
export const SUMMARY_SENTENCES = { min: 3, max: 5 } as const;
export const KEY_POINTS = { min: 3, max: 7 } as const;

/**
 * Limits of one answer of the model. The longer the answer, the longer the user waits.
 * Amounts and dates are limited in every part of the text, the other lists in the whole document.
 */
export const MAX_AMOUNTS = 20;
export const MAX_DATES = 15;
export const MAX_KEYWORDS = 10;
export const MAX_ENTITIES = 30;
export const MAX_SUSPICIOUS_INSTRUCTIONS = 10;

/**
 * Amounts and dates are read from parts of the text at the same time. With the question about
 * the whole document it makes 6 calls: a Worker cannot keep more connections open.
 */
export const PART_CHARS = 6_000;
export const MAX_PARTS = 5;
export const MAX_TEXT_CHARS = 120_000;
export const MAX_PAGE_CHARS = 30_000;

/** Normal text reaches MAX_TEXT_CHARS much earlier. This stops on files with thousands of scans. */
export const MAX_READ_PAGES = 500;

/** Scans are read with AI, a few pages at most. The text layer leaves room for their text. */
export const MAX_OCR_PAGES = 3;
export const MAX_OCR_PAGE_CHARS = 5000;
export const MAX_TEXT_LAYER_CHARS = MAX_TEXT_CHARS - MAX_OCR_PAGES * MAX_OCR_PAGE_CHARS;

/** A page with fewer non-blank characters counts as a scan: it may still have a stamped number. */
export const MIN_PAGE_CHARS = 20;

export const MAX_FILE_NAME_CHARS = 255;
export const MAX_PDF_TITLE_CHARS = 500;

/** Request body limit in bytes. Polish letters take two bytes in UTF-8, JSON escapes take more. */
export const MAX_ANALYZE_BODY_BYTES = 600 * 1024;
export const MAX_OCR_BODY_BYTES = 1.5 * 1024 * 1024;
