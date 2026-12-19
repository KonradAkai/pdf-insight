import type { Warning } from '../../shared/schema/result.ts';
import { keepTogether } from '../lib/format.ts';
import styles from './WarningsPanel.module.css';

/** What the user should know before trusting the result. */
export function WarningsPanel({ warnings }: { warnings: Warning[] }) {
  if (warnings.length === 0) return null;

  return (
    <section className={styles.panel}>
      <h2>Na co zwrócić uwagę</h2>
      <ul className={styles.list}>
        {warnings.map(({ code, message, quotes }) => (
          <li key={code}>
            {keepTogether(message)}
            {quotes && (
              <details>
                <summary>Pokaż ten fragment</summary>
                {quotes.map((quote) => (
                  <blockquote key={quote} className={styles.quote}>
                    {quote}
                  </blockquote>
                ))}
              </details>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
