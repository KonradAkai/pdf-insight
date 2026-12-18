import { analysisResultSchema } from '../shared/schema/result.ts';
import { evaluate, totalScore } from './evaluate.ts';
import { readExpectations, readJson } from './files.ts';

/** Checks a downloaded result against a file with expected facts about the same document. */

const [resultPath, expectationsPath] = process.argv.slice(2);
if (!resultPath || !expectationsPath) {
  throw new Error('Usage: npm run eval -- <result.json> <expectations.json>');
}

const result = analysisResultSchema.parse(await readJson(resultPath));
const { expected, text } = await readExpectations(expectationsPath);

const checks = evaluate(result, expected, text);
const lines = checks.map(
  ({ name, score, missing }) =>
    `${score.toFixed(2)}  ${name}${missing.length > 0 ? `: ${missing.join(', ')}` : ''}`,
);
const total = totalScore(checks);
lines.push('', `Score ${total.toFixed(2)}/${checks.length} (${percent(total, checks.length)})`, '');
process.stdout.write(lines.join('\n'));

/** Rounded down, so 100% means that every check passed. */
function percent(part: number, whole: number): string {
  return `${Math.floor((part / whole) * 100)}%`;
}
