import type { ReactNode } from 'react';
import styles from './Stage.module.css';

interface Props {
  /** Only decorates the text, so screen readers skip it. */
  picture: ReactNode;
  /** A file is being dragged over the page. */
  isTarget?: boolean;
  /** Lower, because the result comes right after it. */
  compact?: boolean;
  children: ReactNode;
}

/** The dark area at the top of every screen: the text on the left, our reader on the right. */
export function Stage({ picture, isTarget = false, compact = false, children }: Props) {
  const classes = [styles.stage, isTarget && styles.target, compact && styles.compact];

  return (
    <div className={classes.filter(Boolean).join(' ')}>
      <div className={styles.content}>{children}</div>
      <div className={styles.picture} aria-hidden="true">
        {picture}
      </div>
    </div>
  );
}
