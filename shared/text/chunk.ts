import { CHUNK_CHARS, SINGLE_CALL_MAX_CHARS } from '../limits.ts';
import type { PageText } from '../schema/api.ts';

/**
 * Splits a long document into parts of similar length, always between pages. A page belongs
 * to the part in which it starts, so a part is at most one page longer than planned.
 */
export function splitPages(pages: PageText[]): PageText[][] {
  const total = pages.reduce((sum, { text }) => sum + text.length, 0);
  if (total <= SINGLE_CALL_MAX_CHARS) return [pages];

  const count = Math.ceil(total / CHUNK_CHARS);
  const parts: PageText[][] = Array.from({ length: count }, () => []);
  let position = 0;
  for (const page of pages) {
    const index = Math.floor((position / total) * count);
    parts[Math.min(index, count - 1)]?.push(page); // an empty last page starts at the very end
    position += page.text.length;
  }
  return parts.filter((part) => part.length > 0);
}
