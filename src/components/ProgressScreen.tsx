import { useEffect, useState } from 'react';
import { listPages } from '../../shared/analysis/warnings.ts';
import { Button } from './Button.tsx';
import styles from './ProgressScreen.module.css';
import { SamplePage } from './SamplePage.tsx';
import { ScreenTitle } from './ScreenTitle.tsx';

interface Props {
  fileName: string;
  step: 'reading' | 'analyzing';
  /** Pages without text that are being read with AI right now. */
  scans: number[];
  startedAt: number;
  onCancel: () => void;
}

export function ProgressScreen({ fileName, step, scans, startedAt, onCancel }: Props) {
  const steps = [readingStep(scans), 'Analiza treści i sprawdzenie wyniku'];
  const current = step === 'reading' ? 0 : 1;

  return (
    <div className={styles.screen}>
      <div className={styles.sample}>
        <SamplePage working />
      </div>
      <div className={styles.content}>
        <ScreenTitle>Czytam {fileName}</ScreenTitle>
        <ol className={styles.steps} aria-live="polite">
          {steps.map((text, index) => (
            <li key={index} className={index === current ? styles.active : styles.waiting}>
              {text}
              {index < current && ': gotowe'}
              {index === current && '…'}
            </li>
          ))}
        </ol>
        <p>
          Zwykle trwa to kilkanaście sekund. Minęło <Seconds since={startedAt} />
        </p>
        <Button variant="secondary" onClick={onCancel}>
          Anuluj
        </Button>
      </div>
    </div>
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

  return <span className={styles.time}>{Math.round((now - since) / 1000)} s.</span>;
}
