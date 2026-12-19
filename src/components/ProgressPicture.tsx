import { useEffect, useState, type CSSProperties } from 'react';
import type { PageText } from '../../shared/schema/api.ts';
import { splitByKind } from '../lib/highlight.ts';
import { JsonBraces } from './JsonBraces.tsx';
import { Mark } from './Mark.tsx';
import styles from './ProgressPicture.module.css';
import { Reader } from './Reader.tsx';

const KINDS = ['name', 'date', 'amount', 'keyword'] as const;

/** The reader goes through the pages of the user's document while the model works. */
export function ProgressPicture({ pages }: { pages: PageText[] }) {
  return (
    <>
      <Reader mood="reading">{pages.length > 0 ? <Pages pages={pages} /> : null}</Reader>
      <JsonBraces>
        {KINDS.map((kind, index) => (
          <li
            key={kind}
            className={styles.empty}
            data-kind={kind}
            style={{ '--step': index } as CSSProperties}
          />
        ))}
      </JsonBraces>
    </>
  );
}

const PAGE_TIME_MS = 2800;

/** What fits on the sheet. */
const VISIBLE_CHARS = 700;

/** Turns the pages one after another, then starts again. */
function Pages({ pages }: { pages: PageText[] }) {
  const [turns, setTurns] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setTurns((count) => count + 1);
    }, PAGE_TIME_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);

  const page = pages[turns % pages.length];
  if (!page) return null;
  return (
    <div key={page.page} className={styles.page}>
      {splitByKind(page.text.slice(0, VISIBLE_CHARS)).map(({ text, kind }, index) =>
        kind ? (
          <Mark key={index} kind={kind}>
            {text}
          </Mark>
        ) : (
          text
        ),
      )}
    </div>
  );
}
