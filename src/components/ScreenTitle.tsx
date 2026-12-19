import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  lang?: string;
  className?: string | undefined;
  children: ReactNode;
}

/**
 * The heading of a new screen. It takes the focus when it appears, so people who use a keyboard
 * or a screen reader continue from the top of the new content.
 */
export function ScreenTitle({ lang, className, children }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <h1 ref={heading} tabIndex={-1} lang={lang} className={className}>
      {children}
    </h1>
  );
}
