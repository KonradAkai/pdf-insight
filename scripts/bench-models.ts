import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { z } from 'zod';
import { analyzeRequestSchema } from '../shared/schema/api.ts';
import { analysisResultSchema } from '../shared/schema/result.ts';
import { MODEL_IDS } from '../worker/ai/models.ts';
import { evaluate, expectationsSchema, totalScore } from './evaluate.ts';

/**
 * Sends the same document to several models through the local Worker and compares the results.
 * Needs "npm run dev:api" with ALLOW_MODEL_OVERRIDE=true. Every call uses the daily free limit.
 */

const API_URL = 'http://localhost:8787/api/analyze';
const PAGE_ORIGIN = 'http://localhost:5173';

const [expectationsPath, outputDir, ...chosenModels] = process.argv.slice(2);
if (!expectationsPath || !outputDir) {
  throw new Error('Usage: npm run bench -- <expectations.json> <output directory> [model...]');
}

const readJson = async (path: string): Promise<unknown> => JSON.parse(await readFile(path, 'utf8'));
const expectations = expectationsSchema
  .extend({ requestFile: z.string() })
  .parse(await readJson(expectationsPath));
const request = analyzeRequestSchema.parse(
  await readJson(resolve(dirname(expectationsPath), expectations.requestFile)),
);
const documentText = request.pages.map(({ text }) => text).join('\n');

const printRow = (...cells: (string | number)[]) =>
  process.stdout.write(`| ${cells.join(' | ')} |\n`);

printRow('Model', 'Time', 'Calls', 'Tokens in / out', 'Neurons', 'Score');
printRow('---', '---', '---', '---', '---', '---');
for (const model of chosenModels.length > 0 ? chosenModels : MODEL_IDS) {
  const startedAt = performance.now();
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: PAGE_ORIGIN, 'X-Model': model },
    body: JSON.stringify(request),
  });
  const seconds = ((performance.now() - startedAt) / 1000).toFixed(1);
  const body: unknown = await response.json();
  const name = model.split('/').at(-1) ?? model;
  await writeFile(join(outputDir, `${name}.json`), JSON.stringify(body, null, 2));

  const result = analysisResultSchema.safeParse(body);
  if (!result.success) {
    printRow(name, `${seconds} s`, `failed: ${response.status} ${JSON.stringify(body)}`);
    continue;
  }
  const checks = evaluate(result.data, expectations, documentText);
  const { calls, inputTokens, outputTokens, neurons } = result.data.meta.usage;
  const score = `${totalScore(checks).toFixed(2)}/${checks.length}`;
  printRow(name, `${seconds} s`, calls, `${inputTokens} / ${outputTokens}`, neurons, score);
}
