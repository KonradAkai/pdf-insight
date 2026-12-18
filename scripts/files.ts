import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { z } from 'zod';
import { analyzeRequestSchema } from '../shared/schema/api.ts';
import { expectationsSchema } from './evaluate.ts';

export async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, 'utf8'));
}

/** Reads the expected facts and the document they describe, saved by extract-pages.ts. */
export async function readExpectations(path: string) {
  const expected = expectationsSchema
    .extend({ requestFile: z.string() }) // relative to the file with the facts
    .parse(await readJson(path));
  const request = analyzeRequestSchema.parse(
    await readJson(resolve(dirname(path), expected.requestFile)),
  );
  return { expected, request, text: request.pages.map(({ text }) => text).join('\n') };
}
