import { useState } from 'react';
import type { AnalysisResult } from '../../shared/schema/result.ts';
import { useFileDrop } from '../lib/useFileDrop.ts';
import { HistoryPanel } from './HistoryPanel.tsx';
import { ScreenTitle } from './ScreenTitle.tsx';
import { Stage } from './Stage.tsx';
import { StartPicture } from './StartPicture.tsx';
import styles from './StartScreen.module.css';
import { UploadButton } from './UploadButton.tsx';

interface Props {
  /** The user came back here, so the heading takes the focus. Not when the page opens. */
  returning: boolean;
  onFiles: (files: File[]) => void;
  onOpen: (result: AnalysisResult) => void;
}

// The space that does not break keeps the second sentence together on a tablet.
const TITLE = 'Wgraj PDF. Zakreślę\u00a0to, co ważne.';

export function StartScreen({ returning, onFiles, onOpen }: Props) {
  const isTarget = useFileDrop(onFiles);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <Stage isTarget={isTarget} picture={<StartPicture isTarget={isTarget} paused={paused} />}>
        {returning ? <ScreenTitle>{TITLE}</ScreenTitle> : <h1>{TITLE}</h1>}
        <p className={styles.lead}>
          Dostaniesz streszczenie, kwoty, daty, osoby i&nbsp;firmy oraz gotowy plik JSON.
        </p>
        <UploadButton text="Wybierz plik PDF" isTarget={isTarget} onFiles={onFiles} />
        <PauseButton
          paused={paused}
          onClick={() => {
            setPaused(!paused);
          }}
        />
      </Stage>
      <div className={styles.below}>
        <p className={styles.privacy}>
          Plik zostaje w&nbsp;Twojej przeglądarce. Do analizy wysyłamy odczytany z&nbsp;niego tekst,
          a&nbsp;przy skanach obraz strony. Przetwarza je Cloudflare Workers&nbsp;AI, a&nbsp;my ich
          nie zapisujemy. Historia wyników jest tylko w&nbsp;tej przeglądarce.
        </p>
        <HistoryPanel onOpen={onOpen} />
      </div>
    </>
  );
}

/** Something that moves all the time can make reading hard, so it must be possible to stop it. */
function PauseButton({ paused, onClick }: { paused: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={styles.pause}
      aria-label={paused ? 'Wznów animację' : 'Zatrzymaj animację'}
      onClick={onClick}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={paused ? 'M4 2l10 6-10 6z' : 'M3 2h4v12H3zM9 2h4v12H9z'} />
      </svg>
    </button>
  );
}
