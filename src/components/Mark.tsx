import type { ReactNode } from 'react';
import styles from './Mark.module.css';

export type Kind = 'amount' | 'date' | 'name' | 'keyword';

interface Props {
  kind: Kind;
  children: ReactNode;
}

/** A value found in the document, highlighted in the color of its kind. */
export function Mark({ kind, children }: Props) {
  return (
    <mark className={styles.mark} data-kind={kind}>
      {children}
    </mark>
  );
}
