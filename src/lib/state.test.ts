import { describe, expect, it } from 'vitest';
import type { AnalyzeRequest } from '../../shared/schema/api.ts';
import { validResult } from '../../shared/schema/fixtures.ts';
import { reducer, type Action, type State } from './state.ts';

const REQUEST: AnalyzeRequest = {
  fileName: 'umowa.pdf',
  pageCount: 1,
  pdfTitle: null,
  truncated: false,
  pages: [{ page: 1, text: 'Umowa najmu', source: 'text' }],
  pagesWithoutText: [],
};
const FILE = new File(['%PDF-'], 'umowa.pdf');
const CHOSEN: Action = { type: 'fileChosen', file: FILE, at: 1000 };
const READ: Action = { type: 'textRead', request: REQUEST };

const run = (...actions: Action[]) => actions.reduce<State>(reducer, { status: 'idle' });

describe('reducer', () => {
  it('goes from the file to the result and measures the time', () => {
    expect(run(CHOSEN)).toEqual({ status: 'reading', file: FILE, scans: [], startedAt: 1000 });
    expect(run(CHOSEN, READ)).toEqual({ status: 'analyzing', request: REQUEST, startedAt: 1000 });
    expect(run(CHOSEN, READ, { type: 'analyzed', result: validResult(), at: 15_200 })).toEqual({
      status: 'done',
      result: validResult(),
      durationMs: 14_200,
    });
  });

  it('says which scans are being read', () => {
    expect(run(CHOSEN, { type: 'scansFound', pages: [11] })).toMatchObject({
      status: 'reading',
      scans: [11],
    });
  });

  it('keeps the text after a failed analysis, so it can be sent again', () => {
    const failed = run(CHOSEN, READ, { type: 'failed', code: 'AI_BUSY' });
    expect(failed).toEqual({ status: 'error', code: 'AI_BUSY', request: REQUEST, file: null });
    expect(reducer(failed, { type: 'retried', at: 20_000 })).toEqual({
      status: 'analyzing',
      request: REQUEST,
      startedAt: 20_000,
    });
  });

  it('keeps the file when reading its scans failed, so it can be read again', () => {
    const failed = run(CHOSEN, { type: 'failed', code: 'AI_TIMEOUT' });
    expect(failed).toEqual({ status: 'error', code: 'AI_TIMEOUT', request: null, file: FILE });
  });

  it.each(['PDF_PASSWORD', 'PDF_INVALID', 'PDF_NO_TEXT', 'FILE_NOT_PDF'] as const)(
    'has nothing to try again after %s',
    (code) => {
      const failed = run(CHOSEN, { type: 'failed', code });
      expect(failed).toEqual({ status: 'error', code, request: null, file: null });
      expect(reducer(failed, { type: 'retried', at: 1 })).toBe(failed);
    },
  );

  it('shows a result from the history without the time of the analysis', () => {
    expect(run({ type: 'opened', result: validResult() })).toEqual({
      status: 'done',
      result: validResult(),
      durationMs: null,
    });
  });

  it('ignores answers that come after a reset', () => {
    const idle = run(CHOSEN, READ, { type: 'reset' });
    expect(idle).toEqual({ status: 'idle' });
    expect(reducer(idle, { type: 'analyzed', result: validResult(), at: 1 })).toBe(idle);
    expect(reducer(idle, READ)).toBe(idle);
  });
});
