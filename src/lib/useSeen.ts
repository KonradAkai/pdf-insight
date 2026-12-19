import { useEffect, useState, type RefObject } from 'react';

/** False until the user scrolls to the element. Animations wait for it, so nobody misses them. */
export function useSeen(element: RefObject<HTMLElement | null>): boolean {
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!element.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { rootMargin: '0px 0px -15% 0px' }, // the top of the element is clearly on the screen
    );
    observer.observe(element.current);
    return () => {
      observer.disconnect();
    };
  }, [element]);

  return seen;
}
