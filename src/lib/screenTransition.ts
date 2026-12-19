import { flushSync } from 'react-dom';

/**
 * Changes the screen smoothly: the browser takes a picture before and after the change, then
 * animates the difference. A browser that cannot do this changes the screen at once.
 */
export function withTransition(change: () => void): void {
  if (document.hidden || !('startViewTransition' in document)) {
    change();
    return;
  }
  const transition = document.startViewTransition(() => {
    flushSync(change); // React has to finish before the second picture
  });
  transition.ready.catch(() => undefined); // the next change came before this one ended
}
