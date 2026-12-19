import { useReducer, useRef } from 'react';
import type { AnalyzeRequest } from '../../shared/schema/api.ts';
import type { AnalysisResult } from '../../shared/schema/result.ts';
import { requestAnalysis } from '../api/client.ts';
import { AppError } from '../api/errors.ts';
import { saveToHistory } from './history.ts';
import { readPdf } from './pdf/read.ts';
import { withTransition } from './screenTransition.ts';
import { reducer, type Action } from './state.ts';

type Report = (action: Action) => void;

/** Runs one analysis at a time and describes its progress as a state, see state.ts. */
export function useAnalysis() {
  const [state, update] = useReducer(reducer, { status: 'idle' });
  const running = useRef<AbortController | null>(null);

  function dispatch(action: Action): void {
    withTransition(() => {
      update(action);
    });
  }

  async function run(
    getRequest: (signal: AbortSignal, report: Report) => Promise<AnalyzeRequest>,
  ): Promise<void> {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    const { signal } = controller;
    // After "Anuluj" the old analysis may still answer. It must not change the screen.
    const report: Report = (action) => {
      if (!signal.aborted) dispatch(action);
    };

    try {
      const request = await getRequest(signal, report);
      report({ type: 'textRead', request });
      const result = await requestAnalysis(request, signal);
      saveToHistory(result);
      report({ type: 'analyzed', result, at: Date.now() });
    } catch (error) {
      report({ type: 'failed', code: error instanceof AppError ? error.code : 'INTERNAL' });
    }
  }

  function start(files: File[]): void {
    const [file] = files;
    if (!file) return; // the file dialog was closed without a choice
    if (files.length > 1) {
      dispatch({ type: 'failed', code: 'FILE_TOO_MANY' });
      return;
    }
    dispatch({ type: 'fileChosen', file, at: Date.now() });
    void run((signal, report) =>
      readPdf(file, signal, (pages) => {
        report({ type: 'scansFound', pages });
      }),
    );
  }

  function retry(): void {
    if (state.status !== 'error') return;
    const { request, file } = state;
    if (file) {
      start([file]); // reading the scans failed, so there is no text yet
    } else if (request) {
      dispatch({ type: 'retried', at: Date.now() });
      void run(() => Promise.resolve(request));
    }
  }

  /** Shows a saved result without asking the model again. */
  function open(result: AnalysisResult): void {
    dispatch({ type: 'opened', result });
  }

  function reset(): void {
    running.current?.abort();
    dispatch({ type: 'reset' });
  }

  return { state, start, retry, open, reset };
}
