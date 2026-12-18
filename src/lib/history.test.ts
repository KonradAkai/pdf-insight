import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { validResult } from '../../shared/schema/fixtures.ts';
import { clearHistory, loadHistory, saveToHistory } from './history.ts';

const KEY = 'pdf-insight:history:v1';

/** A minimal localStorage, because tests run in Node. */
function fakeStorage(content: Record<string, string> = {}) {
  const items = new Map(Object.entries(content));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

const resultOf = (fileName: string) => {
  const result = validResult();
  return { ...result, document: { ...result.document, fileName } };
};
const fileNames = () => loadHistory().map(({ result }) => result.document.fileName);

beforeEach(() => {
  vi.stubGlobal('localStorage', fakeStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('history', () => {
  it('is empty at first', () => {
    expect(loadHistory()).toEqual([]);
  });

  it('keeps whole results, the newest first', () => {
    saveToHistory(resultOf('a.pdf'));
    saveToHistory(resultOf('b.pdf'));
    expect(fileNames()).toEqual(['b.pdf', 'a.pdf']);
    expect(loadHistory()[0]?.result).toEqual(resultOf('b.pdf'));
  });

  it('keeps the last 10 results', () => {
    for (let number = 1; number <= 12; number++) saveToHistory(resultOf(`${number}.pdf`));
    expect(fileNames()).toHaveLength(10);
    expect(fileNames()[0]).toBe('12.pdf');
    expect(fileNames()[9]).toBe('3.pdf');
  });

  it('can be cleared', () => {
    saveToHistory(resultOf('a.pdf'));
    clearHistory();
    expect(loadHistory()).toEqual([]);
  });
});

describe('history changed outside of the app', () => {
  it('skips broken items and keeps the correct ones', () => {
    saveToHistory(resultOf('a.pdf'));
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '') as { items: unknown[] };
    const [item] = stored.items as { result: object }[];
    stored.items = [{ ...item, result: { ...item?.result, summary: 5 } }, item, 'nonsense'];
    localStorage.setItem(KEY, JSON.stringify(stored));
    expect(fileNames()).toEqual(['a.pdf']);
  });

  it.each(['', 'not JSON', 'null', '[]', '{"version":2,"items":[]}'])(
    'reads %j as an empty history',
    (content) => {
      vi.stubGlobal('localStorage', fakeStorage({ [KEY]: content }));
      expect(loadHistory()).toEqual([]);
    },
  );
});

describe('a browser that blocks storage', () => {
  it('works without the history', () => {
    const blocked = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
    expect(() => {
      saveToHistory(resultOf('a.pdf'));
      clearHistory();
    }).not.toThrow();
    expect(loadHistory()).toEqual([]);
  });
});
