import type { AnalysisResult } from '../../shared/schema/result.ts';
import { toJson } from '../lib/download.ts';
import styles from './JsonPreview.module.css';

/** The same text that "Pobierz JSON" saves. React escapes it, so it is never treated as HTML. */
export function JsonPreview({ result }: { result: AnalysisResult }) {
  return (
    <details className={styles.preview}>
      <summary>Podgląd JSON</summary>
      <pre className={styles.code}>{toJson(result)}</pre>
    </details>
  );
}
