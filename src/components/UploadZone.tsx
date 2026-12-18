import { useEffect, useState } from 'react';
import styles from './UploadZone.module.css';

interface Props {
  buttonText: string;
  onFiles: (files: File[]) => void;
}

/** A label around a real file input, so it works with a click, a tap and the keyboard. */
export function UploadZone({ buttonText, onFiles }: Props) {
  const dragging = useFileDrop(onFiles);

  return (
    <label className={`${styles.zone} ${dragging ? styles.dragging : ''}`}>
      <input
        type="file"
        accept="application/pdf,.pdf"
        className={styles.input}
        onChange={(event) => {
          onFiles([...(event.currentTarget.files ?? [])]);
          event.currentTarget.value = ''; // lets the user choose the same file again
        }}
      />
      <span className={styles.button}>{buttonText}</span>
      <span>{dragging ? 'Upuść plik' : 'albo przeciągnij go tutaj'}</span>
      <span className={styles.hint}>Jeden dokument, do 10 MB</span>
    </label>
  );
}

/** Accepts a file dropped anywhere on the page. Returns true while a file is dragged over it. */
function useFileDrop(onFiles: (files: File[]) => void): boolean {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    const showTarget = () => {
      setDragging(true);
    };
    const hideTarget = (event: DragEvent) => {
      if (event.relatedTarget === null) setDragging(false); // left the window
    };
    const acceptFiles = (event: DragEvent) => {
      setDragging(false);
      onFiles([...(event.dataTransfer?.files ?? [])]);
    };
    window.addEventListener('dragover', showTarget, { signal });
    window.addEventListener('dragleave', hideTarget, { signal });
    window.addEventListener('drop', acceptFiles, { signal });
    return () => {
      listeners.abort();
    };
  }, [onFiles]);

  return dragging;
}
