import { useEffect, useState } from 'react';
import { listPages } from '../../shared/analysis/warnings.ts';
import type { PageText } from '../../shared/schema/api.ts';
import { breakAfterUnderscores } from '../lib/format.ts';
import { Button } from './Button.tsx';
import { ProgressPicture } from './ProgressPicture.tsx';
import styles from './ProgressScreen.module.css';
import { ScreenTitle } from './ScreenTitle.tsx';
import { Stage } from './Stage.tsx';

interface Props {
  fileName: string;
  step: 'reading' | 'analyzing';
  /** Pages without text that are being read with AI right now. */
  scans: number[];
  /** The text of the document. Empty until it is read. */
  pages: PageText[];
  startedAt: number;
  onCancel: () => void;
}

export function ProgressScreen({ fileName, step, scans, pages, startedAt, onCancel }: Props) {
  const steps = [readingStep(scans), 'Analiza treści i sprawdzenie wyniku'];
  const current = step === 'reading' ? 0 : 1;

  return (
    <Stage picture={<ProgressPicture pages={pages} />}>
      <ScreenTitle className={styles.title}>Czytam {breakAfterUnderscores(fileName)}</ScreenTitle>
      <ol className={styles.steps} aria-live="polite">
        {steps.map((text, index) => (
          <li key={index} className={index === current ? styles.active : styles.waiting}>
            {text}
            {index < current && ': gotowe'}
            {index === current && '…'}
          </li>
        ))}
      </ol>
      <p className={styles.time}>
        Zwykle trwa to kilkanaście sekund. Minęło&nbsp;
        <Seconds since={startedAt} />
      </p>
      <Button variant="secondary" onClick={onCancel}>
        Anuluj
      </Button>
    </Stage>
  );
}

function readingStep(scans: number[]): string {
  if (scans.length === 0) return 'Odczyt tekstu z pliku';
  const pages = listPages(scans);
  return scans.length === 1 ? `Odczyt skanu ze strony ${pages}` : `Odczyt skanów ze stron ${pages}`;
}

function Seconds({ since }: { since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);

  return <>{Math.round((now - since) / 1000)} s.</>;
}
