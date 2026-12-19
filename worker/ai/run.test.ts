import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiBinding } from '../env.ts';
import { chatCompletion, testEnv } from '../testing.ts';
import { BACKUP_AFTER_MS, callModel } from './run.ts';

/** An AI that answers when the test says so. A stopped call fails, as in Workers AI. */
function slowAi() {
  const calls: {
    signal: AbortSignal;
    answer: (text: string) => void;
    fail: (error: Error) => void;
  }[] = [];
  const binding: AiBinding = {
    run: (_model, _inputs, { signal }) =>
      new Promise((resolve, reject) => {
        const answer = (text: string) => {
          resolve(chatCompletion(text));
        };
        calls.push({ signal, answer, fail: reject });
        signal.addEventListener('abort', () => {
          reject(signal.reason as Error);
        });
      }),
  };
  return { binding, calls };
}

const model = '@cf/google/gemma-4-26b-a4b-it';

const ask = (AI: AiBinding, signal = new AbortController().signal) =>
  callModel({ env: testEnv({ AI }), model, signal }, {});

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a call that waits too long', () => {
  it('gets a backup, and the answer that comes first counts', async () => {
    const { binding, calls } = slowAi();
    const answer = ask(binding);
    await vi.advanceTimersByTimeAsync(BACKUP_AFTER_MS - 1);
    expect(calls).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    calls[1]?.answer('from the backup');

    expect((await answer).text).toBe('from the backup');
    expect(calls[0]?.signal.aborted).toBe(true); // the slow call does not use neurons any more
  });

  it('still counts when it ends before the backup', async () => {
    const { binding, calls } = slowAi();
    const answer = ask(binding);
    await vi.advanceTimersByTimeAsync(BACKUP_AFTER_MS);
    calls[0]?.answer('from the first call');

    expect((await answer).text).toBe('from the first call');
    expect(calls[1]?.signal.aborted).toBe(true);
  });

  it('is not disturbed by an error of the backup', async () => {
    const { binding, calls } = slowAi();
    const answer = ask(binding);
    await vi.advanceTimersByTimeAsync(BACKUP_AFTER_MS);
    calls[1]?.fail(new Error('3040: Capacity temporarily exceeded'));
    await vi.advanceTimersByTimeAsync(1000);
    calls[0]?.answer('from the first call');

    expect((await answer).text).toBe('from the first call');
  });

  it('ends together with its backup at the time limit of the analysis', async () => {
    const { binding, calls } = slowAi();
    const limit = new AbortController();
    const answer = ask(binding, limit.signal);
    const failure = expect(answer).rejects.toMatchObject({ code: 'AI_TIMEOUT' });
    await vi.advanceTimersByTimeAsync(BACKUP_AFTER_MS);
    limit.abort(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));

    await failure;
    expect(calls.map(({ signal }) => signal.aborted)).toEqual([true, true]);
  });
});

describe('a call that ends in time', () => {
  it('has no backup', async () => {
    const { binding, calls } = slowAi();
    const answer = ask(binding);
    calls[0]?.answer('quick');
    expect((await answer).text).toBe('quick');

    expect(vi.getTimerCount()).toBe(0);
    expect(calls).toHaveLength(1);
  });

  it('reports its error at once', async () => {
    const { binding, calls } = slowAi();
    const failure = expect(ask(binding)).rejects.toMatchObject({ code: 'AI_QUOTA_EXHAUSTED' });
    calls[0]?.fail(new Error('3036: You have used up your daily free allocation'));
    await failure;
    expect(calls).toHaveLength(1);
  });
});
