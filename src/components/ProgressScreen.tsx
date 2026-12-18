import { useEffect, useState } from 'react';
import { Button } from './Button.tsx';
import styles from './ProgressScreen.module.css';
import { SamplePage } from './SamplePage.tsx';
import { ScreenTitle } from './ScreenTitle.tsx';

interface Props {
  fileName: string;
  step: 'reading' | 'analyzing';
  startedAt: number;
  onCancel: () => void;
}

const STEPS = [
  { id: 'reading', text: 'Odczyt tekstu z pliku' },
  { id: 'analyzing', text: 'Analiza treści i sprawdzenie wyniku' },
] as const;

export function ProgressScreen({ fileName, step, startedAt, onCancel }: Props) {
  const current = STEPS.findIndex(({ id }) => id === step);

  return (
    <div className={styles.screen}>
      <div className={styles.sample}>
        <SamplePage working />
      </div>
      <div className={styles.content}>
        <ScreenTitle>Czytam {fileName}</ScreenTitle>
        <ol className={styles.steps} aria-live="polite">
          {STEPS.map(({ id, text }, index) => (
            <li key={id} className={index === current ? styles.active : styles.waiting}>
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
