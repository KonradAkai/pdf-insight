import { describe, expect, it } from 'vitest';
import { analysisResultSchema } from '../../shared/schema/result.ts';
import { SAMPLE_RESULT } from './sample.ts';

describe('the sample result', () => {
  it('has the same schema as a real one', () => {
    expect(analysisResultSchema.parse(SAMPLE_RESULT)).toEqual(SAMPLE_RESULT);
  });

  it('shows everything that a result can have', () => {
    expect(SAMPLE_RESULT.warnings.map(({ code }) => code)).toEqual([
      'PROMPT_INJECTION_SUSPECTED',
      'OCR_USED',
    ]);
    expect(new Set(SAMPLE_RESULT.amounts.map(({ currency }) => currency)).size).toBe(2);
    expect(SAMPLE_RESULT.dates.length).toBeGreaterThan(5);
    expect(SAMPLE_RESULT.entities.people).not.toEqual([]);
  });
});
