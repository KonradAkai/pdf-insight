import { useEffect, useRef, useState } from 'react';
import type { AnalysisResult } from '../../shared/schema/result.ts';
import { formatTime } from '../lib/format.ts';
import { clearHistory, loadHistory } from '../lib/history.ts';
import { SAMPLE_RESULT } from '../lib/sample.ts';
import styles from './HistoryPanel.module.css';

/**
 * The last results or, for a new user, a sample one. Opening a result shows it at once, without
 * another call to the model.
 */
export function HistoryPanel({ onOpen }: { onOpen: (result: AnalysisResult) => void }) {
  const [items] = useState(loadHistory);
  const [cleared, setCleared] = useState(false);

  // The pressed button disappears, so the message takes the focus and the keyboard still works.
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    message.current?.focus();
  }, [cleared]);

  if (cleared) {
    return (
      <p ref={message} tabIndex={-1}>
        Historia wyczyszczona.
      </p>
    );
  }
  if (items.length === 0) {
    return (
      <section className={styles.panel}>
        <h2>Nie masz pliku pod ręką?</h2>
        <button
          type="button"
          className={styles.open}
          onClick={() => {
            onOpen(SAMPLE_RESULT);
          }}
        >
          Zobacz wynik dla przykładowej umowy
        </button>
      </section>
    );
  }

  return (
    <section className={styles.panel}>
      <h2>Ostatnie analizy</h2>
      <ul className={styles.list}>
        {items.map(({ id, savedAt, result }) => (
          <li key={id} className={styles.item}>
            <button
              type="button"
              className={styles.open}
              onClick={() => {
                onOpen(result);
              }}
            >
              {result.document.title ?? result.document.fileName}
            </button>
            <span className={styles.time}>{formatTime(savedAt)}</span>
          </li>
        ))}
      </ul>
      <div>
        <button
          type="button"
          className={styles.clear}
          onClick={() => {
            clearHistory();
            setCleared(true);
          }}
        >
          Wyczyść historię
        </button>
      </div>
    </section>
  );
}
