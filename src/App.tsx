import { useEffect, useState } from 'react';
import styles from './App.module.css';
import { ErrorScreen } from './components/ErrorScreen.tsx';
import { Footer } from './components/Footer.tsx';
import { ProgressScreen } from './components/ProgressScreen.tsx';
import { ResultScreen } from './components/ResultScreen.tsx';
import { StartScreen } from './components/StartScreen.tsx';
import { useAnalysis } from './lib/useAnalysis.ts';

const REPOSITORY = 'https://github.com/KonradAkai/pdf-insight';

export function App() {
  useIgnoredDrops();

  return (
    <div className={styles.page}>
      <header className={styles.brand}>
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="27" height="32" />
        PDF Insight
        <a href={REPOSITORY}>Kod na GitHubie</a>
      </header>
      <main className={styles.main}>
        <Screen />
      </main>
      <Footer />
    </div>
  );
}

/** One screen for every state of the analysis. */
function Screen() {
  const { state, start, retry, open, reset } = useAnalysis();
  const [returning, setReturning] = useState(false);

  function goToStart() {
    setReturning(true);
    reset();
  }

  switch (state.status) {
    case 'idle':
      return <StartScreen returning={returning} onFiles={start} onOpen={open} />;
    case 'reading':
    case 'analyzing':
      return (
        <ProgressScreen
          fileName={state.status === 'reading' ? state.file.name : state.request.fileName}
          step={state.status}
          scans={state.status === 'reading' ? state.scans : []}
          pages={state.status === 'analyzing' ? state.request.pages : []}
          startedAt={state.startedAt}
          onCancel={goToStart}
        />
      );
    case 'done':
      return (
        <ResultScreen result={state.result} durationMs={state.durationMs} onReset={goToStart} />
      );
    case 'error':
      return (
        <ErrorScreen
          code={state.code}
          onRetry={(state.request ?? state.file) && retry}
          onFiles={start}
          onOpen={open}
        />
      );
  }
}

/** By default a browser opens a dropped file, which would replace this page with the PDF. */
function useIgnoredDrops() {
  useEffect(() => {
    const listeners = new AbortController();
    const ignore = (event: DragEvent) => {
      event.preventDefault();
    };
    window.addEventListener('dragover', ignore, { signal: listeners.signal });
    window.addEventListener('drop', ignore, { signal: listeners.signal });
    return () => {
      listeners.abort();
    };
  }, []);
}
