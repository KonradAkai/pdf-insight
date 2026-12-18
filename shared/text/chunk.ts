import { MAX_PARTS, PART_CHARS } from '../limits.ts';
import type { PageText } from '../schema/api.ts';

/**
 * Splits the text into parts of similar length, always between pages. A page belongs to the part
 * in which it starts, so a part is at most one page longer than planned.
 */
export function splitPages(pages: PageText[]): PageText[][] {
  const total = pages.reduce((sum, { text }) => sum + text.length, 0);
  const count = Math.min(Math.ceil(total / PART_CHARS), MAX_PARTS);
  if (count <= 1) return [pages];

  const parts: PageText[][] = Array.from({ length: count }, () => []);
  let position = 0;
  for (const page of pages) {
    const index = Math.floor((position / total) * count);
    parts[Math.min(index, count - 1)]?.push(page); // an empty last page starts at the very end
    position += page.text.length;
  }
  return parts.filter((part) => part.length > 0);
}
