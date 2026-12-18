import styles from './SamplePage.module.css';

/** Grey lines stand for ordinary text: x, y, width. */
const TEXT_LINES = [
  [24, 62, 152],
  [100, 84, 76],
  [24, 106, 128],
  [24, 128, 60],
  [24, 150, 152],
  [24, 172, 96],
  [128, 194, 48],
  [24, 216, 140],
  [92, 238, 84],
  [24, 260, 112],
] as const;

const FOUND = [
  { text: 'Anna Lis', x: 24, y: 84, width: 68, color: '--mark-name' },
  { text: '1 czerwca', x: 92, y: 128, width: 76, color: '--mark-date' },
  { text: '4 500,00 zł', x: 24, y: 194, width: 94, color: '--mark-amount' },
  { text: 'kaucja', x: 24, y: 238, width: 58, color: '--mark-keyword' },
];

/** A picture of what the app does: it reads a page and highlights the important values. */
export function SamplePage({ working = false }: { working?: boolean }) {
  return (
    <svg
      viewBox="0 0 200 290"
      className={`${styles.page} ${working ? styles.working : ''}`}
      aria-hidden="true"
    >
      <path className={styles.paper} d="M1 1h158l40 40v248H1z" />
      <path className={styles.paper} d="M159 1v40h40" />
      <rect className={styles.heading} x="24" y="30" width="104" height="11" rx="2" />
      {TEXT_LINES.map(([x, y, width]) => (
        <rect key={y} className={styles.line} x={x} y={y - 8} width={width} height="8" rx="2" />
      ))}
      <g>
        {FOUND.map(({ text, x, y, width, color }) => (
          <rect
            key={text}
            className={styles.mark}
            style={{ fill: `var(${color})` }}
            x={x - 5}
            y={y - 13}
            width={width}
            height="18"
            rx="5"
          />
        ))}
      </g>
      {FOUND.map(({ text, x, y }) => (
        <text key={text} className={styles.text} x={x} y={y}>
          {text}
        </text>
      ))}
    </svg>
  );
}
