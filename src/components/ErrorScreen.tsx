import { ERROR_MESSAGES, type AppErrorCode } from '../api/errors.ts';
import { keepTogether } from '../lib/format.ts';
import { useFileDrop } from '../lib/useFileDrop.ts';
import { Button } from './Button.tsx';
import styles from './ErrorScreen.module.css';
import { Reader } from './Reader.tsx';
import { ScreenTitle } from './ScreenTitle.tsx';
import { Stage } from './Stage.tsx';
import { UploadButton } from './UploadButton.tsx';

interface Props {
  code: AppErrorCode;
  /** Missing when trying again cannot help, for example when the file is not a PDF. */
  onRetry: (() => void) | null;
  onFiles: (files: File[]) => void;
}

export function ErrorScreen({ code, onRetry, onFiles }: Props) {
  const isTarget = useFileDrop(onFiles);

  return (
    <Stage isTarget={isTarget} picture={<Reader mood={isTarget ? 'excited' : 'sad'} />}>
      <div className={styles.message} role="alert">
        <ScreenTitle>Nie ma wyniku</ScreenTitle>
        <p className={styles.text}>{keepTogether(ERROR_MESSAGES[code])}</p>
      </div>
      <div className={styles.actions}>
        {onRetry && <Button onClick={onRetry}>Spróbuj ponownie</Button>}
        <UploadButton
          text="Wybierz inny plik"
          variant={onRetry ? 'secondary' : 'primary'}
          isTarget={isTarget}
          onFiles={onFiles}
        />
      </div>
    </Stage>
  );
}
