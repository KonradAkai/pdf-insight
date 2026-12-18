import type { AnalyzeRequest } from '../../shared/schema/api.ts';
import type { AnalysisResult } from '../../shared/schema/result.ts';
import { isFileError, type AppErrorCode } from '../api/errors.ts';

/** One analysis from the file to the result. Each state has only the data that exists in it. */
export type State =
  | { status: 'idle' }
  /** scans: numbers of the pages without text that are being read with AI. */
  | { status: 'reading'; file: File; scans: number[]; startedAt: number }
  | { status: 'analyzing'; request: AnalyzeRequest; startedAt: number }
  /** durationMs is null for a result opened from the history. */
  | { status: 'done'; result: AnalysisResult; durationMs: number | null }
  /** What can be tried again: the text or, when its scans could not be read, the whole file. */
  | { status: 'error'; code: AppErrorCode; request: AnalyzeRequest | null; file: File | null };

/** "at" is the time of the event. The reducer stays pure, so it never reads the clock. */
export type Action =
  | { type: 'fileChosen'; file: File; at: number }
  | { type: 'scansFound'; pages: number[] }
  | { type: 'textRead'; request: AnalyzeRequest }
  | { type: 'analyzed'; result: AnalysisResult; at: number }
  | { type: 'opened'; result: AnalysisResult }
  | { type: 'failed'; code: AppErrorCode }
  | { type: 'retried'; at: number }
  | { type: 'reset' };

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'fileChosen':
      return { status: 'reading', file: action.file, scans: [], startedAt: action.at };

    case 'scansFound':
      return state.status === 'reading' ? { ...state, scans: action.pages } : state;

    case 'textRead':
      if (state.status !== 'reading') return state;
      return { status: 'analyzing', request: action.request, startedAt: state.startedAt };

    case 'analyzed':
      if (state.status !== 'analyzing') return state;
      return {
        status: 'done',
        result: action.result,
        durationMs: action.at - state.startedAt,
      };

    case 'opened':
      return { status: 'done', result: action.result, durationMs: null };

    case 'failed':
      return {
        status: 'error',
        code: action.code,
        request: state.status === 'analyzing' ? state.request : null,
        file: state.status === 'reading' && !isFileError(action.code) ? state.file : null,
      };

    case 'retried':
      if (state.status !== 'error' || !state.request) return state;
      return { status: 'analyzing', request: state.request, startedAt: action.at };

    case 'reset':
      return { status: 'idle' };
  }
}
