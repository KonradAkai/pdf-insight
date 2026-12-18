import { useState } from 'react';
import type { AnalysisResult } from '../../shared/schema/result.ts';
import { formatTime } from '../lib/format.ts';
import { clearHistory, loadHistory } from '../lib/history.ts';
import { Button } from './Button.tsx';
import styles from './HistoryPanel.module.css';

/** The last results. Opening one shows it at once, without another call to the model. */
export function HistoryPanel({ onOpen }: { onOpen: (result: AnalysisResult) => void }) {
  const [items, setItems] = useState(loadHistory);
  if (items.length === 0) return null;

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
        <Button
          variant="secondary"
          onClick={() => {
            clearHistory();
            setItems([]);
          }}
        >
          Wyczyść historię
        </Button>
      </div>
    </section>
  );
}
