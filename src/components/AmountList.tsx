import type { CSSProperties } from 'react';
import type { AnalysisResult } from '../../shared/schema/result.ts';
import { groupAmounts } from '../lib/amounts.ts';
import { formatAmount, keepTogether } from '../lib/format.ts';
import styles from './AmountList.module.css';

interface Props {
  amounts: AnalysisResult['amounts'];
  contextLanguage: string;
}

const SHORT_LIST = 8;

/** Amounts as a bar chart: the largest first, one scale for each currency. */
export function AmountList({ amounts, contextLanguage }: Props) {
  const groups = groupAmounts(amounts);

  return (
    <div className={styles.groups}>
      {groups.map(({ currency, items }) => (
        <div key={currency} className={styles.group}>
          {groups.length > 1 && <h3>{currency}</h3>}
          <ul className={items.length > SHORT_LIST ? styles.columns : undefined}>
            {items.map(({ value, context, share }) => (
              <li
                key={`${value} ${context}`}
                className={styles.row}
                style={{ '--share': share } as CSSProperties}
              >
                <span className={styles.value}>{formatAmount(value, currency)}</span>
                <span className={styles.context} lang={contextLanguage}>
                  {keepTogether(context)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
