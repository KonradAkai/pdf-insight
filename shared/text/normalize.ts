/** Cleans the text of one page and keeps its line breaks. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFKC') // splits ligatures, turns non-breaking spaces into ordinary ones
    .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '') // invisible characters
    .replace(/[\u2010\u2011]/g, '-')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** How many lines at the top and at the bottom of a page can be a header or a footer. */
const EDGE_LINES = 2;

/**
 * Removes headers and footers: lines from the edge of a page repeated on most pages.
 * The first page keeps them, because they can hold a company name or a document number.
 */
export function removeRepeatedLines<Page extends { page: number; text: string }>(
  pages: Page[],
): Page[] {
  if (pages.length < 3) return pages;

  const pagesWithLine = new Map<string, number>();
  for (const { page, text } of pages) {
    const lines = text.split('\n');
    const edges = [...lines.slice(0, EDGE_LINES), ...lines.slice(-EDGE_LINES)];
    for (const line of new Set(edges.map((edge) => maskPageNumber(edge, page)))) {
      pagesWithLine.set(line, (pagesWithLine.get(line) ?? 0) + 1);
    }
  }

  return pages.map((current, index) => {
    if (index === 0) return current;
    const lines = current.text.split('\n').filter((line) => {
      const count = pagesWithLine.get(maskPageNumber(line, current.page)) ?? 0;
      return line === '' || count <= pages.length / 2;
    });
    return { ...current, text: lines.join('\n') };
  });
}

/**
 * "Wersja 2.0, strona 2 z 9" on page 2 -> "Wersja 2.0, strona # z 9", so all footers look the same.
 * Other numbers stay: two invoices in one file may differ only in the total.
 */
function maskPageNumber(line: string, page: number): string {
  return line.replace(new RegExp(`(?<![\\d.,/-])${page}(?![.,/-]?\\d)`), '#');
}
