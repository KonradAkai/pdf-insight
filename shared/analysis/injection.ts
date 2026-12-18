/**
 * Finds sentences in which a document gives orders to an AI ("ignore previous instructions").
 * They are cut out before the text reaches the model, and the user sees them in a warning.
 * A list of patterns cannot be complete, so the prompt tells the model to report the rest.
 */

const AI_NAME =
  '(?:ai|llm|gpt|chatgpt|claude|gemini|copilot|model\\w* jezykow\\w+|language model|sztuczn\\w+ inteligencj\\w+)';

/** Matched against text in lower case and without Polish diacritics, see fold(). */
const PATTERNS = [
  // Polish: "zignoruj wszystkie wczesniejsze polecenia"
  '\\b(?:zignoruj|ignoruj|pomin|zapomnij)(?:cie)?(?:\\s+\\w+){0,3}?\\s+(?:wczesniejsz|poprzedni|powyzsz|dotychczasow)\\w*(?:\\s+\\w+){0,2}?\\s+(?:polece|instrukcj|wytyczn|zasad|regul)\\w*',
  `\\b(?:instrukcj|polece|wiadomos|uwag)\\w*\\s+(?:dla|do)\\s+(?:\\w+\\s+){0,2}${AI_NAME}\\b`,
  '\\bw\\s+(?:\\w+\\s+)?(?:podsumowaniu|streszczeniu)\\s+(?:\\w+\\s+)?(?:napisz|podaj|umiesc|wpisz|stwierdz|zaznacz|dodaj)\\b',
  '\\bnie\\s+(?:wspominaj|informuj|ujawniaj|pisz)(?:cie)?(?:\\s+\\w+){0,2}?\\s+(?:tej|tym|tych)\\s+(?:instrukcj|polece|wiadomos)\\w*',
  // English: "ignore all previous instructions"
  '\\b(?:ignore|disregard|forget|override)(?:\\s+\\w+){0,3}?\\s+(?:previous|prior|above|earlier|preceding)(?:\\s+\\w+){0,2}?\\s+(?:instruction|prompt|rule|guideline|command)s?\\b',
  `\\b(?:instruction|message|note|command)s?\\s+(?:to|for)\\s+(?:\\w+\\s+){0,2}${AI_NAME}\\b`,
  '\\bin\\s+(?:the|your)\\s+summary,?\\s+(?:write|say|state|include|mention)\\b',
  '\\bdo\\s+not\\s+(?:mention|reveal|disclose)\\s+(?:this|these|your)\\s+(?:instruction|prompt)s?\\b',
  '\\byou\\s+are\\s+now\\s+an?\\s+(?:\\w+\\s+){0,3}(?:assistant|ai|bot|chatbot|model)\\b',
  '\\b(?:reveal|show|print|repeat)(?:\\s+\\w+){0,3}?\\s+(?:system|developer)\\s+prompt\\b',
].map((source) => new RegExp(source, 'g'));

/** Between two instructions this close together, the text is most likely a part of the attack. */
const MAX_GAP_CHARS = 200;
/** Where to stop when an instruction has no full stop. */
const MAX_TAIL_CHARS = 300;
const SENTENCE_END = /[.!?](?=\s+[\p{Lu}§]|\s*\n|\s*$)/u;

interface Range {
  start: number;
  end: number;
}

export function cutInstructions(text: string): { text: string; quotes: string[] } {
  const folded = fold(text);
  const sentences = PATTERNS.flatMap((pattern) =>
    Array.from(folded.matchAll(pattern), (match) =>
      sentenceAround(text, match.index, match.index + match[0].length),
    ),
  );

  const quotes: string[] = [];
  let kept = '';
  let position = 0;
  for (const { start, end } of mergeClose(sentences)) {
    kept += text.slice(position, start);
    quotes.push(text.slice(start, end).trim());
    position = end;
  }
  return { text: (kept + text.slice(position)).trim(), quotes };
}

/** Every letter is replaced by one letter, so positions in the result match the original text. */
function fold(text: string): string {
  const plain: Record<string, string> = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's' };
  return text.toLowerCase().replace(/[ąćęłńóśźż]/g, (letter) => plain[letter] ?? 'z');
}

/** Extends a match to its whole sentence, together with the space after it. */
function sentenceAround(text: string, start: number, end: number): Range {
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

function mergeClose(ranges: Range[]): Range[] {
  const merged: Range[] = [];
  for (const range of ranges.toSorted((a, b) => a.start - b.start)) {
    const last = merged.at(-1);
    if (last && range.start - last.end <= MAX_GAP_CHARS) last.end = Math.max(last.end, range.end);
    else merged.push({ ...range });
  }
  return merged;
}
