import buttonStyles from './Button.module.css';
import styles from './UploadButton.module.css';

interface Props {
  text: string;
  variant?: 'primary' | 'secondary';
  /** A file is being dragged over the page. */
  isTarget: boolean;
  onFiles: (files: File[]) => void;
}

/** A label around a real file input, so it works with a click, a tap and the keyboard. */
export function UploadButton({ text, variant = 'primary', isTarget, onFiles }: Props) {
  return (
    <div>
      <label className={`${buttonStyles[variant]} ${styles.label}`}>
        <input
          type="file"
          accept="application/pdf,.pdf"
          className={styles.input}
          onChange={(event) => {
            onFiles([...(event.currentTarget.files ?? [])]);
            event.currentTarget.value = ''; // lets the user choose the same file again
          }}
        />
        {text}
      </label>
      <p className={styles.hint}>
        {isTarget ? (
          'Upuść plik tutaj'
        ) : (
          <>
            <span className={styles.drag}>Możesz też przeciągnąć go tutaj.</span>{' '}
            Do&nbsp;10&nbsp;MB.
          </>
        )}
      </p>
    </div>
  );
}
