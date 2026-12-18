import { useEffect, useState } from 'react';
import { fetchApiVersion } from '../api/client.ts';
import styles from './Footer.module.css';

const REPOSITORY = 'https://github.com/KonradAkai/pdf-insight';

/** Shows both versions, because the page and the API are deployed separately. */
export function Footer() {
  const [apiVersion, setApiVersion] = useState('sprawdzam');
  useEffect(() => {
    void fetchApiVersion().then((version) => {
      setApiVersion(version ?? 'brak połączenia');
    });
  }, []);

  return (
    <footer className={styles.footer}>
      <span>Wersja strony: {import.meta.env.VITE_APP_VERSION}</span>
      <span>Wersja API: {apiVersion}</span>
      <a href={REPOSITORY}>Kod źródłowy na GitHubie</a>
    </footer>
  );
}
