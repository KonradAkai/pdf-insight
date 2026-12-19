import { useRef, type ReactNode } from 'react';
import type { AnalysisResult } from '../../shared/schema/result.ts';
import { downloadJson } from '../lib/download.ts';
import {
  breakAfterUnderscores,
  formatDate,
  formatPages,
  formatSeconds,
  formatTime,
  keepTogether,
  languageName,
} from '../lib/format.ts';
import { useSeen } from '../lib/useSeen.ts';
import { AmountList } from './AmountList.tsx';
import { Button } from './Button.tsx';
import { JsonPreview } from './JsonPreview.tsx';
import { Mark, type Kind } from './Mark.tsx';
import { Reader } from './Reader.tsx';
import styles from './ResultScreen.module.css';
import { ScreenTitle } from './ScreenTitle.tsx';
import { Stage } from './Stage.tsx';
import { Timeline } from './Timeline.tsx';
import { WarningsPanel } from './WarningsPanel.tsx';

interface Props {
  result: AnalysisResult;
  /** From choosing the file to the result. Unknown for a result opened from the history. */
  durationMs: number | null;
  onReset: () => void;
}

/** Texts from the document are marked with its language, so a screen reader reads them correctly. */
export function ResultScreen({ result, durationMs, onReset }: Props) {
  const { document, entities, meta } = result;

  return (
    <article>
      <Stage compact picture={<Reader mood="happy" />}>
        <ScreenTitle className={styles.title} lang={document.language}>
          {document.title ? keepTogether(document.title) : breakAfterUnderscores(document.fileName)}
        </ScreenTitle>
        <dl className={styles.facts}>
          <Fact name="Rodzaj">{document.type}</Fact>
          {document.date && <Fact name="Data">{formatDate(document.date)}</Fact>}
          <Fact name="Język">{languageName(document.language)}</Fact>
          <Fact name="Długość">{formatPages(document.pages)}</Fact>
          {document.title && <Fact name="Plik">{document.fileName}</Fact>}
          {durationMs === null ? (
            <Fact name="Analiza z">{formatTime(meta.analyzedAt)}</Fact>
          ) : (
            <Fact name="Gotowe w">{formatSeconds(durationMs)}</Fact>
          )}
          {meta.model === 'mock' && <Fact name="MOCK">przykładowe dane, bez AI</Fact>}
        </dl>
        <div className={styles.actions}>
          <Button
            onClick={() => {
              downloadJson(result);
            }}
          >
            Pobierz JSON
          </Button>
          <Button variant="secondary" onClick={onReset}>
            Analizuj inny plik
          </Button>
        </div>
      </Stage>

      <WarningsPanel warnings={result.warnings} />

      <div className={styles.blocks}>
        <Block title="Podsumowanie" size="wide">
          <p className={styles.summary} lang={document.language}>
            {keepTogether(result.summary)}
          </p>
        </Block>
        <Block title="Najważniejsze punkty" size="narrow">
          <ul className={styles.points} lang={document.language}>
            {result.keyPoints.map((point) => (
              <li key={point}>{keepTogether(point)}</li>
            ))}
          </ul>
        </Block>

        <Words title="Osoby" kind="name" words={entities.people} />
        <Words title="Organizacje" kind="name" words={entities.organizations} />
        <Words
          title="Słowa kluczowe"
          kind="keyword"
          words={result.keywords}
          language={document.language}
        />

        {/* These may have dozens of rows, so they come after everything that is short. */}
        <Block title="Daty" kind="date" isEmpty={result.dates.length === 0}>
          <Timeline dates={result.dates} contextLanguage={document.language} />
        </Block>
        <Block title="Kwoty" kind="amount" isEmpty={result.amounts.length === 0}>
          <AmountList amounts={result.amounts} contextLanguage={document.language} />
        </Block>

        <JsonPreview result={result} />
      </div>
    </article>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className={styles.fact}>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

interface BlockProps {
  title: string;
  /** Colors the block. Without it, the block is neutral. */
  kind?: Kind;
  /** The whole width when missing. */
  size?: 'wide' | 'narrow' | 'third';
  isEmpty?: boolean;
  children: ReactNode;
}

function Block({ title, kind, size, isEmpty = false, children }: BlockProps) {
  const block = useRef<HTMLElement>(null);
  const seen = useSeen(block);
  const classes = [styles.block, size && styles[size], !seen && styles.waiting];

  return (
    <section ref={block} className={classes.filter(Boolean).join(' ')} data-kind={kind}>
      <h2>{title}</h2>
      {isEmpty ? <p className={styles.empty}>Nie znaleziono</p> : children}
    </section>
  );
}

interface WordsProps {
  title: string;
  kind: 'name' | 'keyword';
  words: string[];
  /** Missing for names, which are the same in every language. */
  language?: string;
}

function Words({ title, kind, words, language }: WordsProps) {
  return (
    <Block title={title} kind={kind} size="third" isEmpty={words.length === 0}>
      <ul className={styles.words} lang={language}>
        {words.map((word) => (
          <li key={word}>
            <Mark kind={kind}>{word}</Mark>
          </li>
        ))}
      </ul>
    </Block>
  );
}
