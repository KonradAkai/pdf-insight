import type { CSSProperties } from 'react';
import { JsonBraces } from './JsonBraces.tsx';
import { Mark } from './Mark.tsx';
import { Reader } from './Reader.tsx';
import styles from './StartPicture.module.css';

/** place: which end of its line the word stands at. Without it, the word is in the middle. */
const FOUND = [
  { kind: 'name', place: 'first', word: 'Anna Lis', value: 'Anna Lis', context: 'najemca' },
  {
    kind: 'date',
    place: '',
    word: '1 czerwca',
    value: '1 czerwca 2026',
    context: 'początek najmu',
  },
  { kind: 'amount', place: 'first', word: '4 500 zł', value: '4 500,00 zł', context: 'czynsz' },
  { kind: 'keyword', place: 'last', word: 'kaucja', value: 'kaucja', context: 'słowo kluczowe' },
] as const;

const step = (index: number) => ({ '--step': index }) as CSSProperties;

interface Props {
  isTarget: boolean;
  paused: boolean;
}

/** A moving picture of what the app does: words on a page turn into data between JSON braces. */
export function StartPicture({ isTarget, paused }: Props) {
  return (
    <div className={`${styles.picture} ${paused ? styles.paused : ''}`}>
      <Reader mood={isTarget ? 'excited' : 'curious'}>
        <p className={`${styles.row} ${styles.title}`}>Umowa najmu</p>
        {FOUND.map(({ kind, place, word }, index) => (
          <div key={kind} style={step(index)}>
            <p className={styles.row} />
            <p className={`${styles.row} ${place && styles[place]}`}>
              <Mark kind={kind}>{word}</Mark>
            </p>
          </div>
        ))}
      </Reader>
      <JsonBraces>
        {FOUND.map(({ kind, value, context }, index) => (
          <li key={kind} className={styles.card} data-kind={kind} style={step(index)}>
            <strong>{value}</strong>
            {context}
          </li>
        ))}
      </JsonBraces>
    </div>
  );
}
