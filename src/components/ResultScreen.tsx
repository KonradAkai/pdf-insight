import type { ReactNode } from 'react';
import type { AnalysisResult } from '../../shared/schema/result.ts';
import { downloadJson } from '../lib/download.ts';
import {
  formatAmount,
  formatDate,
  formatPages,
  formatSeconds,
  formatTime,
  keepNumbersWhole,
  languageName,
} from '../lib/format.ts';
import { Button } from './Button.tsx';
import { JsonPreview } from './JsonPreview.tsx';
import { Mark } from './Mark.tsx';
import styles from './ResultScreen.module.css';
import { ScreenTitle } from './ScreenTitle.tsx';
import { ValueTable } from './ValueTable.tsx';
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
    <article className={styles.sheet}>
      <header className={styles.header}>
        <ScreenTitle lang={document.language}>{document.title ?? document.fileName}</ScreenTitle>
        <dl className={styles.facts}>
          <Fact name="Rodzaj">{document.type}</Fact>
          {document.date && <Fact name="Data">{formatDate(document.date)}</Fact>}
          <Fact name="Język">{languageName(document.language)}</Fact>
          <Fact name="Długość">{formatPages(document.pages)}</Fact>
          <Fact name="Plik">{document.fileName}</Fact>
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
      </header>

      <WarningsPanel warnings={result.warnings} />

      <div className={styles.columns}>
        <div className={styles.column}>
          <Section title="Podsumowanie">
            <p className={styles.summary} lang={document.language}>
              {keepNumbersWhole(result.summary)}
            </p>
          </Section>
          <Section title="Najważniejsze punkty">
            <ul className={styles.points} lang={document.language}>
              {result.keyPoints.map((point) => (
                <li key={point}>{keepNumbersWhole(point)}</li>
              ))}
            </ul>
          </Section>
        </div>

        <div className={styles.column}>
          <Section title="Organizacje" isEmpty={entities.organizations.length === 0}>
            <Names names={entities.organizations} />
          </Section>
          <Section title="Osoby" isEmpty={entities.people.length === 0}>
            <Names names={entities.people} />
          </Section>
          <Section title="Słowa kluczowe" isEmpty={result.keywords.length === 0}>
            <ul className={styles.keywords} lang={document.language}>
              {result.keywords.map((keyword) => (
                <li key={keyword}>
                  <Mark kind="keyword">{keyword}</Mark>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>

      {/* The tables may have dozens of rows, so they come after everything that is short. */}
      <div className={styles.columns}>
        <Section title="Daty" isEmpty={result.dates.length === 0}>
          <ValueTable
            kind="date"
            contextLanguage={document.language}
            headers={['Data', 'Wydarzenie']}
            rows={result.dates.map(({ date, context }) => ({ value: formatDate(date), context }))}
          />
        </Section>
        <Section title="Kwoty" isEmpty={result.amounts.length === 0}>
          <ValueTable
            kind="amount"
            contextLanguage={document.language}
            headers={['Kwota', 'Czego dotyczy']}
            rows={result.amounts.map(({ value, currency, context }) => ({
              value: formatAmount(value, currency),
              context,
            }))}
          />
        </Section>
      </div>

      <JsonPreview result={result} />
    </article>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

interface SectionProps {
  title: string;
  isEmpty?: boolean;
  children: ReactNode;
}

function Section({ title, isEmpty = false, children }: SectionProps) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {isEmpty ? <p className={styles.empty}>Nie znaleziono</p> : children}
    </section>
  );
}

function Names({ names }: { names: string[] }) {
  return (
    <ul className={styles.names}>
      {names.map((name) => (
        <li key={name}>
          <Mark kind="name">{name}</Mark>
        </li>
      ))}
    </ul>
  );
}
