import type { ReactNode } from 'react';
import styles from './Mark.module.css';

interface Props {
  kind: 'amount' | 'date' | 'name' | 'keyword';
  children: ReactNode;
}

/** A value found in the document, highlighted in the color of its kind. */
export function Mark({ kind, children }: Props) {
  return <mark className={`${styles.mark} ${styles[kind]}`}>{children}</mark>;
}
