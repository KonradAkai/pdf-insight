import { Mark } from './Mark.tsx';
import styles from './ValueTable.module.css';

interface Props {
  kind: 'amount' | 'date';
  headers: [string, string];
  contextLanguage: string;
  rows: { value: string; context: string }[];
}

/** Amounts or dates with a short explanation of each. */
export function ValueTable({ kind, headers, contextLanguage, rows }: Props) {
  const valueClass = `${styles.value} ${kind === 'amount' ? styles.amount : ''}`;

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col" className={valueClass}>
            {headers[0]}
          </th>
          <th scope="col">{headers[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ value, context }) => (
          <tr key={`${value} ${context}`}>
            <td className={valueClass}>
              <Mark kind={kind}>{value}</Mark>
            </td>
            <td lang={contextLanguage}>{context}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
