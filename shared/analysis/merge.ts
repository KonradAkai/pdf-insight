import type { AiResponse, Description, Values } from '../schema/ai.ts';

/**
 * Joins the description of the document with the lists from all its parts. The dates are put in
 * order like a timeline. Not with localeCompare: its first use takes more time than the Worker has.
 */
export function mergeAnswers(description: Description, parts: Values[]): AiResponse {
  const inLowerCase = (name: string) => name.toLowerCase();
  return {
    ...description,
    organizations: uniqueBy(description.organizations, inLowerCase),
    people: uniqueBy(description.people, inLowerCase),
    keywords: uniqueBy(description.keywords, inLowerCase),
    amounts: joinLists(
      parts.map(({ amounts }) => amounts),
      ({ value, currency }) => `${value} ${currency}`,
    ),
    dates: joinLists(
      parts.map(({ dates }) => dates),
      ({ date }) => date,
    ).sort((first, second) => Date.parse(first.date) - Date.parse(second.date)),
    suspiciousInstructions: parts.flatMap(({ suspiciousInstructions }) => suspiciousInstructions),
  };
}

/**
 * The same value twice in one part is two facts: the rent and the deposit may be equal. In a later
 * part it is most likely the same fact in other words, so only the first part lists it.
 */
function joinLists<Item extends { context: string }>(
  lists: Item[][],
  getValue: (item: Item) => string,
): Item[] {
  const listed = new Set<string>();
  return lists.flatMap((list) => {
    const added = list.filter((item) => !listed.has(getValue(item)));
    for (const item of added) listed.add(getValue(item));
    return uniqueBy(added, (item) => `${getValue(item)} ${item.context.toLowerCase()}`);
  });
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
