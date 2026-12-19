import { useEffect, useState } from 'react';

/** Accepts a file dropped anywhere on the page. Returns true while a file is dragged over it. */
export function useFileDrop(onFiles: (files: File[]) => void): boolean {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    const showTarget = () => {
      setDragging(true);
    };
    const hideTarget = (event: DragEvent) => {
      if (event.relatedTarget === null) setDragging(false); // left the window
    };
    const acceptFiles = (event: DragEvent) => {
      setDragging(false);
      onFiles([...(event.dataTransfer?.files ?? [])]);
    };
    window.addEventListener('dragover', showTarget, { signal });
    window.addEventListener('dragleave', hideTarget, { signal });
    window.addEventListener('drop', acceptFiles, { signal });
    return () => {
      listeners.abort();
    };
  }, [onFiles]);

  return dragging;
}
