import type { AiResponse, Description, Values } from '../schema/ai.ts';

/**
 * Joins the description of the document with the lists from all its parts. The dates are put in
 * order like a timeline. Not with localeCompare: its first use takes more time than the Worker has.
 */
export function mergeAnswers(description: Description, parts: Values[]): AiResponse {
  return {
    ...description,
    amounts: parts.flatMap(({ amounts }) => amounts),
    dates: parts
      .flatMap(({ dates }) => dates)
      .sort((first, second) => Date.parse(first.date) - Date.parse(second.date)),
    suspiciousInstructions: parts.flatMap(({ suspiciousInstructions }) => suspiciousInstructions),
  };
}

/** Lists every person, organization, amount and date once. The first mention wins. */
export function removeDuplicates(answer: AiResponse): AiResponse {
  return {
    ...answer,
    organizations: uniqueBy(answer.organizations, (name) => name.toLowerCase()),
    people: uniqueBy(answer.people, (name) => name.toLowerCase()),
    amounts: uniqueBy(answer.amounts, ({ value, currency }) => `${value} ${currency}`),
    dates: uniqueBy(answer.dates, ({ date }) => date),
    keywords: uniqueBy(answer.keywords, (keyword) => keyword.toLowerCase()),
  };
}

function uniqueBy<Item>(items: Item[], getKey: (item: Item) => string): Item[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = getKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
