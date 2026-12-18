import { expect, it } from 'vitest';
import { jsonFileName } from './download.ts';

it.each([
  ['umowa.pdf', 'umowa.insight.json'],
  ['Skan 2026.PDF', 'Skan 2026.insight.json'],
  ['raport.v2.pdf', 'raport.v2.insight.json'],
])('names the download of %s as %s', (pdf, json) => {
  expect(jsonFileName(pdf)).toBe(json);
});
