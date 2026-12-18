import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { z } from 'zod';
import { analyzeRequestSchema } from '../shared/schema/api.ts';
import { analysisResultSchema } from '../shared/schema/result.ts';
import { evaluate, expectationsSchema, totalScore } from './evaluate.ts';

/** Checks a downloaded result against a file with expected facts about the same document. */

const [resultPath, expectationsPath] = process.argv.slice(2);
if (!resultPath || !expectationsPath) {
  throw new Error('Usage: npm run eval -- <result.json> <expectations.json>');
}

const readJson = async (path: string): Promise<unknown> => JSON.parse(await readFile(path, 'utf8'));

const result = analysisResultSchema.parse(await readJson(resultPath));
const expectations = expectationsSchema
  .extend({ requestFile: z.string() }) // written by extract-pages.ts, relative to this file
  .parse(await readJson(expectationsPath));
const request = analyzeRequestSchema.parse(
  await readJson(resolve(dirname(expectationsPath), expectations.requestFile)),
);

const checks = evaluate(result, expectations, request.pages.map(({ text }) => text).join('\n'));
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
