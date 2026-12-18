import type { Warning } from '../schema/result.ts';

/** Warnings shown to the user next to the result. The messages are in Polish, like the whole UI. */

export function noTextPagesWarning(pages: number[]): Warning {
  const message =
    pages.length === 1
      ? `Strona ${listPages(pages)} nie zawiera tekstu (to prawdopodobnie skan) i nie została odczytana, więc nie ma jej w analizie.`
      : `Strony ${listPages(pages)} nie zawierają tekstu (to prawdopodobnie skany) i nie zostały odczytane, więc nie ma ich w analizie.`;
  return { code: 'NO_TEXT_PAGES', message, pages };
}

export function ocrWarning(pages: number[]): Warning {
  const message =
    pages.length === 1
      ? `Strona ${listPages(pages)} to skan. Odczytaliśmy ją automatycznie, więc porównaj dane z oryginałem.`
      : `Strony ${listPages(pages)} to skany. Odczytaliśmy je automatycznie, więc porównaj dane z oryginałem.`;
  return { code: 'OCR_USED', message, pages };
}

export interface FoundInstruction {
  page: number;
  quote: string;
}

export function injectionWarning(instructions: FoundInstruction[]): Warning {
  const pages = [...new Set(instructions.map(({ page }) => page))].sort((a, b) => a - b);
  return {
    code: 'PROMPT_INJECTION_SUSPECTED',
    message: `W dokumencie jest instrukcja dla AI (s. ${listPages(pages)}). Pominęliśmy ją w analizie.`,
    pages,
    quotes: instructions.map(({ quote }) => quote),
  };
}

export function ungroundedWarning(values: string[]): Warning {
  return {
    code: 'UNGROUNDED_REMOVED',
    message: `Usunęliśmy z wyniku wartości, których nie udało się potwierdzić w tekście dokumentu: ${values.join(', ')}.`,
  };
}

export function truncatedWarning(): Warning {
  return {
    code: 'TRUNCATED',
    message: 'Dokument jest bardzo długi, więc przeanalizowaliśmy tylko jego początek.',
  };
}

/**
 * [3, 4, 9] -> "3, 4 i 9", [4, 5, 6, 7] -> "4-7". Intl.ListFormat could join the words, but loading
 * its data takes 17 ms on first use, and the Worker has only 10 ms of CPU time per request.
 */
export function listPages(pages: number[]): string {
  const groups: { first: number; last: number }[] = [];
  for (const page of pages) {
    const group = groups.at(-1);
    if (group && page === group.last + 1) group.last = page;
    else groups.push({ first: page, last: page });
  }

  const items = groups.flatMap(({ first, last }) => {
    if (first === last) return [`${first}`];
    return last === first + 1 ? [`${first}`, `${last}`] : [`${first}-${last}`];
  });
  const allButLast = items.slice(0, -1).join(', ');
  const last = items.at(-1) ?? '';
  return allButLast ? `${allButLast} i ${last}` : last;
}
