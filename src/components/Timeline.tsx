import type { CSSProperties } from 'react';
import type { AnalysisResult } from '../../shared/schema/result.ts';
import { formatDate, keepTogether } from '../lib/format.ts';
import { buildTimeline } from '../lib/timeline.ts';
import { Mark } from './Mark.tsx';
import styles from './Timeline.module.css';

interface Props {
  dates: AnalysisResult['dates'];
  contextLanguage: string;
}

/** Dates as a chart, to see when most of them fall, and below as a list to read. */
export function Timeline({ dates, contextLanguage }: Props) {
  return (
    <div className={styles.timeline}>
      <Chart dates={dates} />
      <ul className={styles.list}>
        {dates.map(({ date, context }) => (
          <li key={`${date} ${context}`} className={styles.row}>
            <time className={styles.date} dateTime={date}>
              <Mark kind="date">{formatDate(date)}</Mark>
            </time>
            <span className={styles.context} lang={contextLanguage}>
              {keepTogether(context)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Rows of dots in the month with the most dates. */
const MAX_ROWS = 10;

/** One dot for every date. Dots from the same month make a pile. */
function Chart({ dates }: { dates: AnalysisResult['dates'] }) {
  const years = buildTimeline(
    dates.map(({ date }) => date),
    new Date(),
  );
  if (years.length === 0) return null;

  const largest = Math.max(...years.flatMap(({ months }) => months.map((month) => month.length)));
  const perRow = Math.ceil(largest / MAX_ROWS);
  return (
    <div
      className={styles.chart}
      style={{ '--years': years.length, '--per-row': perRow } as CSSProperties}
      aria-hidden="true"
    >
      {years.map(({ year, afterBreak, months, today }) => (
        <div key={year} className={`${styles.year} ${afterBreak ? styles.afterBreak : ''}`}>
          <div className={styles.months}>
            {months.map((places, month) => (
              <div key={month} className={styles.month}>
                {places.map((place) => (
                  <span
                    key={place}
                    className={styles.dot}
                    style={{ '--place': place } as CSSProperties}
                    title={
                      dates[place] && `${formatDate(dates[place].date)}: ${dates[place].context}`
                    }
                  />
                ))}
              </div>
            ))}
            {today !== null && (
              <div
                className={`${styles.today} ${today > 0.5 ? styles.late : ''}`}
                style={{ '--today': today } as CSSProperties}
              >
                <span>dziś</span>
              </div>
            )}
          </div>
          <span className={styles.label}>{year}</span>
        </div>
      ))}
    </div>
  );
}
