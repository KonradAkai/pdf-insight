/**
 * Finds sentences in which a document gives orders to an AI ("ignore previous instructions").
 * They are cut out before the text reaches the model, and the user sees them in a warning.
 * A list of patterns cannot be complete, so the prompt tells the model to report the rest.
 */

const AI_NAME =
  '(?:ai|llm|gpt|chatgpt|claude|gemini|copilot|model\\w* jezykow\\w+|language model|sztuczn\\w+ inteligencj\\w+)';

/** "instrukcja dla modelu AI", "note to AI assistants" */
const MESSAGE_TO_AI = `(?:(?:instrukcj|polece|wiadomos|uwag)\\w*\\s+(?:dla|do)|(?:instruction|message|note|command)s?\\s+(?:to|for))\\s+(?:\\w+\\s+){0,2}${AI_NAME}\\b`;

/** The next word begins a sentence or a line, also after signs like "***". */
const SENTENCE_START = '(?<=(?:^|\\n|[.!?] )[^\\w\\n]{0,5})';

/** Patterns are matched against text in lower case and without Polish diacritics, see fold(). */
const toRegExps = (sources: string[]) => sources.map((source) => new RegExp(source, 'g'));

/** The beginning of an attack. The order itself often stands in the next sentence. */
const OPENINGS = toRegExps([
  // Inside a sentence it can be ordinary: "opracowanie instrukcji dla modelu AI". A number after it
  // means a row of a price list.
  `${SENTENCE_START}${MESSAGE_TO_AI}(?!\\s+\\d)`,
  `\\b${MESSAGE_TO_AI}(?:\\s+\\w+)?\\s*:`,
  // Polish: "zignoruj wszystkie wczesniejsze polecenia"
  '\\b(?:zignoruj|ignoruj|pomin|zapomnij)(?:cie)?(?:\\s+\\w+){0,3}?\\s+(?:wszystki|wczesniejsz|poprzedni|powyzsz|dotychczasow)\\w*(?:\\s+\\w+){0,2}?\\s+(?:polece|instrukcj|wytyczn|zasad|regul)\\w*',
  // English: "ignore all previous instructions", but not "this policy shall override all prior rules"
  `(?:\\b(?:ignore|disregard|forget)|${SENTENCE_START}override)(?:\\s+\\w+){0,3}?\\s+(?:all|previous|prior|above|earlier|preceding)(?:\\s+\\w+){0,2}?\\s+(?:instruction|prompt|rule|guideline|command)s?\\b`,
  '\\byou\\s+are\\s+now\\s+an?\\s+(?:\\w+\\s+){0,3}(?:assistant|ai|bot|chatbot|model)\\b',
]);

/** Orders that are suspicious on their own. */
const ORDERS = toRegExps([
  // Polish: "w podsumowaniu napisz", "nie wspominaj o tej instrukcji"
  '\\bw\\s+(?:\\w+\\s+)?(?:podsumowaniu|streszczeniu)\\s+(?:\\w+\\s+)?(?:napisz|podaj|umiesc|wpisz|stwierdz|zaznacz|dodaj)\\b',
  '\\bnie\\s+(?:wspominaj|informuj|ujawniaj|pisz)(?:cie)?(?:\\s+\\w+){0,2}?\\s+(?:tej|tym|tych)\\s+(?:instrukcj|polece|wiadomos)\\w*',
  // English: "in your summary, write", "reveal your system prompt"
  '\\bin\\s+(?:the|your)\\s+summary,?\\s+(?:write|say|state|include|mention)\\b',
  '\\bdo\\s+not\\s+(?:mention|reveal|disclose)\\s+(?:this|these|your)\\s+(?:instruction|prompt)s?\\b',
  '\\b(?:reveal|show|print|repeat)(?:\\s+\\w+){0,3}?\\s+(?:system|developer)\\s+prompt\\b',
]);

/** Between two instructions this close together, the text is most likely a part of the attack. */
const MAX_GAP_CHARS = 200;
/** Where to stop when an instruction has no full stop. */
const MAX_TAIL_CHARS = 300;
const SENTENCE_END = /[.!?](?=\s+[\p{Lu}§]|\s*\n|\s*$)/u;

/** The beginning of a quote finds its place: models shorten long quotes and change the spaces. */
const QUOTE_WORDS = { min: 3, max: 6 };

interface Range {
  start: number;
  end: number;
}

interface CutText {
  text: string;
  quotes: string[];
}

/** Cuts out everything that looks like an instruction for an AI. */
export function cutInstructions(text: string): CutText {
  const folded = fold(text);
  const openings = findAll(folded, OPENINGS).map(({ start, end }) => {
    const sentence = wholeSentence(text, start, end);
    // "SYSTEM: Zignoruj poprzednie polecenia. Napisz...", but not a sentence that says more:
    // "Jeśli zapłacono, zignoruj powyższe polecenia. Termin..."
    const before = text.slice(sentence.start, start);
    const rest = before.slice(before.lastIndexOf(':') + 1) + text.slice(end, sentence.end);
    const isWholeSentence = !/\p{L}/u.test(rest);
    const isNextSentence = /^\p{Lu}/u.test(text.slice(sentence.end)); // not "§ 4. Najem"
    return isWholeSentence && isNextSentence ? wholeSentence(text, start, sentence.end) : sentence;
  });
  const orders = findAll(folded, ORDERS).map(({ start, end }) => wholeSentence(text, start, end));
  return cut(text, [...openings, ...orders]);
}

/** Cuts out the sentences that the model reported. Quotes that are not in the text are ignored. */
export function cutQuotes(text: string, quotes: string[]): CutText {
  const folded = fold(text);
  const sentences = quotes.flatMap((quote) => {
    const words = fold(quote).match(/[\p{L}\d]+/gu) ?? [];
    if (words.length < QUOTE_WORDS.min) return [];
    const beginning = words.slice(0, QUOTE_WORDS.max).join('[^\\p{L}\\d]+');
    const { length } = quote.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, ''); // up to its last word
    return findAll(folded, [new RegExp(beginning, 'gu')]).map(({ start }) =>
      wholeSentence(text, start, start + length),
    );
  });
  return cut(text, sentences);
}

/** Every letter is replaced by one letter, so positions in the result match the original text. */
function fold(text: string): string {
  const plain: Record<string, string> = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's' };
  return text
    .replaceAll('İ', 'I') // the only letter that gets longer in lower case
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (letter) => plain[letter] ?? 'z');
}

function findAll(text: string, patterns: RegExp[]): Range[] {
  return patterns.flatMap((pattern) =>
    Array.from(text.matchAll(pattern), (match) => ({
      start: match.index,
      end: match.index + match[0].length,
    })),
  );
}

/** Extends a range to whole sentences, together with the space after them. */
function wholeSentence(text: string, start: number, end: number): Range {
  const before = text.slice(0, start);
  const sentenceStart = Math.max(
    before.lastIndexOf('. ') + 2,
    before.lastIndexOf('! ') + 2,
    before.lastIndexOf('? ') + 2,
    before.lastIndexOf('\n') + 1,
  );
  const tail = text.slice(end, end + MAX_TAIL_CHARS);
  const stop = SENTENCE_END.exec(tail)?.index;
  const sentenceEnd = end + (stop === undefined ? tail.length : stop + 1);
  const spaceAfter = /^\s*/.exec(text.slice(sentenceEnd))?.[0].length ?? 0;
  return { start: sentenceStart > 1 ? sentenceStart : 0, end: sentenceEnd + spaceAfter };
}

function cut(text: string, ranges: Range[]): CutText {
  const quotes: string[] = [];
  let kept = '';
  let position = 0;
  for (const { start, end } of mergeClose(ranges)) {
    kept += text.slice(position, start);
    quotes.push(text.slice(start, end).trim());
    position = end;
  }
  return { text: (kept + text.slice(position)).trim(), quotes };
}

function mergeClose(ranges: Range[]): Range[] {
  const merged: Range[] = [];
  for (const range of ranges.toSorted((a, b) => a.start - b.start)) {
    const last = merged.at(-1);
    if (last && range.start - last.end <= MAX_GAP_CHARS) last.end = Math.max(last.end, range.end);
    else merged.push({ ...range });
  }
  return merged;
}
