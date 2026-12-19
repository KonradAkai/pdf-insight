import { useEffect, type RefObject } from 'react';

/** Closer than this, in pixels, the eyes turn only a little. */
const FULL_LOOK = 260;

/**
 * Tells the styles of an element where the pointer is: --look-x and --look-y go from -1 to 1.
 * A style property changes nothing in React, so following the pointer never renders the page.
 */
export function useLookAtPointer(element: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const follow = (event: PointerEvent) => {
      if (!element.current) return;
      const { left, top, width } = element.current.getBoundingClientRect();
      const x = event.clientX - (left + width / 2);
      const y = event.clientY - top;
      const distance = Math.max(FULL_LOOK, Math.hypot(x, y));
      element.current.style.setProperty('--look-x', `${x / distance}`);
      element.current.style.setProperty('--look-y', `${y / distance}`);
    };
    window.addEventListener('pointermove', follow);
    return () => {
      window.removeEventListener('pointermove', follow);
    };
  }, [element]);
}
