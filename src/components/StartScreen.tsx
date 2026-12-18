import type { AnalysisResult } from '../../shared/schema/result.ts';
import { HistoryPanel } from './HistoryPanel.tsx';
import { SamplePage } from './SamplePage.tsx';
import { ScreenTitle } from './ScreenTitle.tsx';
import styles from './StartScreen.module.css';
import { UploadZone } from './UploadZone.tsx';

interface Props {
  /** The user came back here, so the heading takes the focus. Not when the page opens. */
  returning: boolean;
  onFiles: (files: File[]) => void;
  onOpen: (result: AnalysisResult) => void;
}

const TITLE = 'Wgraj PDF, a dostaniesz streszczenie, kluczowe dane i plik JSON';

export function StartScreen({ returning, onFiles, onOpen }: Props) {
  return (
    <div className={styles.screen}>
      <div className={styles.content}>
        {returning ? <ScreenTitle>{TITLE}</ScreenTitle> : <h1>{TITLE}</h1>}
        <UploadZone buttonText="Wybierz plik PDF" onFiles={onFiles} />
        <p className={styles.privacy}>
          Plik zostaje w Twojej przeglądarce. Do analizy wysyłamy odczytany z niego tekst, a przy
          skanach obraz strony. Przetwarza je Cloudflare Workers AI, a my ich nie zapisujemy.
          Historia wyników jest tylko w tej przeglądarce.
        </p>
        <HistoryPanel onOpen={onOpen} />
      </div>
      <div className={styles.sample}>
        <SamplePage />
      </div>
    </div>
  );
}
