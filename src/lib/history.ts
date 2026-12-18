import { z } from 'zod';
import { analysisResultSchema, type AnalysisResult } from '../../shared/schema/result.ts';

/** The last results, kept only in this browser. The text of the document is never saved. */

const KEY = 'pdf-insight:history:v1';
const MAX_ITEMS = 10;

const itemSchema = z.object({
  id: z.string(),
  savedAt: z.iso.datetime(),
  result: analysisResultSchema,
});
export type HistoryItem = z.infer<typeof itemSchema>;

const historySchema = z.object({ version: z.literal(1), items: z.array(z.unknown()) });

/** The storage may hold old or damaged data, so every item is checked and broken ones skipped. */
export function loadHistory(): HistoryItem[] {
  try {
    const { items } = historySchema.parse(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    return items.flatMap((item) => {
      const parsed = itemSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    });
  } catch {
    return []; // nothing saved yet, or the browser blocks the storage
  }
}

export function saveToHistory(result: AnalysisResult): void {
  const item: HistoryItem = {
    id: crypto.randomUUID(),
    savedAt: new Date().toISOString(),
    result,
  };
  const items = [item, ...loadHistory()].slice(0, MAX_ITEMS);
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, items }));
  } catch {
    // The storage is full or blocked. The result is on the screen anyway.
  }
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // The browser blocks the storage, so there is nothing to clear.
  }
}
