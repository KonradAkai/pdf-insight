import { analysisResultSchema } from '../../shared/schema/result.ts';
import json from './sample.json';

/** A real result for an invented lease. It shows what the app does without a file and without AI. */
export const SAMPLE_RESULT = analysisResultSchema.parse(json);
