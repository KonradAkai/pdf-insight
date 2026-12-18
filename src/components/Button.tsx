import type { ReactNode } from 'react';
import styles from './Button.module.css';

interface Props {
  children: ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
}

export function Button({ children, onClick, variant = 'primary' }: Props) {
  return (
    <button type="button" className={styles[variant]} onClick={onClick}>
      {children}
    </button>
  );
}
