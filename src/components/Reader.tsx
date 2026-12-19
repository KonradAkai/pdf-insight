import { useRef, type ReactNode } from 'react';
import { useLookAtPointer } from '../lib/useLookAtPointer.ts';
import styles from './Reader.module.css';

interface Props {
  mood?: 'curious' | 'excited' | 'reading' | 'happy' | 'sad';
  /** What is written on the sheet. Grey lines when there is nothing to show. */
  children?: ReactNode;
}

/** Our character: a document that can see, so it reads and highlights itself. */
export function Reader({ mood = 'curious', children }: Props) {
  const sheet = useRef<HTMLDivElement>(null);
  useLookAtPointer(sheet);

  return (
    <div ref={sheet} className={`${styles.sheet} ${styles[mood]}`}>
      <svg className={styles.face} viewBox="0 0 110 62">
        <path className={styles.brow} d="M10 12q14-9 27-2" />
        <path className={styles.brow} d="M62 7q14-7 27 3" />
        <g className={styles.eyes}>
          <circle cx="27" cy="42" r="17" />
          <circle cx="76" cy="42" r="17" />
          <g className={styles.pupils}>
            <circle cx="27" cy="42" r="8" />
            <circle cx="76" cy="42" r="8" />
          </g>
        </g>
        <path className={styles.smile} d="M12 46q15-20 30 0M61 46q15-20 30 0" />
      </svg>
      {children ?? <div className={styles.lines} />}
    </div>
  );
}
