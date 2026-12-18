import { ERROR_MESSAGES, type AppErrorCode } from '../api/errors.ts';
import { Button } from './Button.tsx';
import styles from './ErrorScreen.module.css';
import { ScreenTitle } from './ScreenTitle.tsx';
import { UploadZone } from './UploadZone.tsx';

interface Props {
  code: AppErrorCode;
  /** Missing when the same text cannot be sent again, for example when the file is not a PDF. */
  onRetry: (() => void) | null;
  onFiles: (files: File[]) => void;
}

export function ErrorScreen({ code, onRetry, onFiles }: Props) {
  return (
    <div className={styles.screen}>
      <div className={styles.message} role="alert">
        <ScreenTitle>Nie ma wyniku</ScreenTitle>
        <p className={styles.text}>{ERROR_MESSAGES[code]}</p>
        {onRetry && <Button onClick={onRetry}>Spróbuj ponownie</Button>}
      </div>
      <UploadZone buttonText="Wybierz inny plik" onFiles={onFiles} />
    </div>
  );
}
