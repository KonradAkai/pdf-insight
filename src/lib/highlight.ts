/** A part of a text. kind is missing for ordinary words. */
export interface Piece {
  text: string;
  kind?: 'amount' | 'date';
}

const DATE = String.raw`\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2} \p{L}+ \d{4}`;
const NUMBER = String.raw`\d+(?:[ \u00a0.,]\d+)*`;
const AMOUNT = String.raw`${NUMBER}\s?(?:zł|PLN|EUR|USD|€|\$)(?!\p{L})|[€$]\s?${NUMBER}`;
const VALUE = new RegExp(`(?<date>${DATE})|${AMOUNT}`, 'giu');

/**
 * Finds what looks like a date or an amount. It only decorates the page that we show while the
 * model works. The values in the result come from the model and are checked in shared/analysis.
 */
export function splitByKind(text: string): Piece[] {
  const pieces: Piece[] = [];
  let end = 0;
  for (const match of text.matchAll(VALUE)) {
    if (match.index > end) pieces.push({ text: text.slice(end, match.index) });
    pieces.push({ text: match[0], kind: match.groups?.date ? 'date' : 'amount' });
    end = match.index + match[0].length;
  }
  if (end < text.length) pieces.push({ text: text.slice(end) });
  return pieces;
}
