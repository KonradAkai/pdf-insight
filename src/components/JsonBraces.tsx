import type { ReactNode } from 'react';
import styles from './JsonBraces.module.css';

/** Data as it looks in a JSON file: a list between two braces. */
export function JsonBraces({ children }: { children: ReactNode }) {
  return (
    <div className={styles.json}>
      <Brace />
      <ul className={styles.cards}>{children}</ul>
      <Brace />
    </div>
  );
}

/** Stretches to the height of the list, but the line stays equally thick. */
function Brace() {
  return (
    <svg className={styles.brace} viewBox="0 0 20 100" preserveAspectRatio="none">
      <path
        vectorEffect="non-scaling-stroke"
        d="M18 1Q9 1 9 10V40Q9 50 2 50Q9 50 9 60V90Q9 99 18 99"
      />
    </svg>
  );
}
