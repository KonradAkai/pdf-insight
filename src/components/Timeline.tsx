import type { CSSProperties } from 'react';
import type { AnalysisResult } from '../../shared/schema/result.ts';
import { formatDate } from '../lib/format.ts';
import { placeOnAxis } from '../lib/timeline.ts';
import { Mark } from './Mark.tsx';
import styles from './Timeline.module.css';

interface Props {
  dates: AnalysisResult['dates'];
  contextLanguage: string;
}

const at = (position: number) => ({ '--position': position }) as CSSProperties;

/** Dates on one line, to see how they spread over the years, and below as a list to read. */
export function Timeline({ dates, contextLanguage }: Props) {
  const axis = placeOnAxis(
    dates.map(({ date }) => date),
    new Date(),
  );

  return (
    <div>
      {axis && (
        <div className={styles.axis} aria-hidden="true">
          <div className={styles.line} />
          {axis.years.map(({ year, position }) => (
            <span key={year} className={styles.year} style={at(position)}>
              {year}
            </span>
          ))}
          {axis.today !== null && (
            <span className={styles.today} style={at(axis.today)}>
              dziś
            </span>
          )}
          {axis.points.map((position, index) => (
            <span
              key={index}
              className={styles.point}
              style={at(position)}
              title={dates[index] && `${formatDate(dates[index].date)}: ${dates[index].context}`}
            />
          ))}
        </div>
      )}
      <ul className={styles.list}>
        {dates.map(({ date, context }) => (
          <li key={`${date} ${context}`} className={styles.row}>
            <time className={styles.date} dateTime={date}>
              <Mark kind="date">{formatDate(date)}</Mark>
            </time>
            <span className={styles.context} lang={contextLanguage}>
              {context}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
