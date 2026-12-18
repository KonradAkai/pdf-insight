import { SamplePage } from './SamplePage.tsx';
import { ScreenTitle } from './ScreenTitle.tsx';
import styles from './StartScreen.module.css';
import { UploadZone } from './UploadZone.tsx';

interface Props {
  /** The user came back here, so the heading takes the focus. Not when the page opens. */
  returning: boolean;
  onFiles: (files: File[]) => void;
}

const TITLE = 'Wgraj PDF, a dostaniesz streszczenie, kluczowe dane i plik JSON';

export function StartScreen({ returning, onFiles }: Props) {
  return (
    <div className={styles.screen}>
      <div className={styles.content}>
        {returning ? <ScreenTitle>{TITLE}</ScreenTitle> : <h1>{TITLE}</h1>}
        <UploadZone buttonText="Wybierz plik PDF" onFiles={onFiles} />
        <p className={styles.privacy}>
          Plik zostaje w Twojej przeglądarce. Do analizy wysyłamy tylko odczytany z niego tekst.
          Przetwarza go Cloudflare Workers AI, a my go nie zapisujemy.
        </p>
      </div>
      <div className={styles.sample}>
        <SamplePage />
      </div>
    </div>
  );
}
