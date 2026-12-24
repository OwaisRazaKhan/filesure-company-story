import { useEffect, useEffectEvent } from 'react';

/**
 * Makes in-page links to collapsed items work: opens the target, scrolls to it and moves focus there.
 * `beforeReveal` runs first, so a list can clear a filter that is hiding the target.
 */
export function useRevealTarget(beforeReveal: (id: string) => void) {
  const prepare = useEffectEvent(beforeReveal);
  useEffect(() => {
    const reveal = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      prepare(id);
      requestAnimationFrame(() => {
        const target = document.getElementById(id);
        if (!(target instanceof HTMLDetailsElement)) return;
        target.open = true;
        target.scrollIntoView();
        target.querySelector('summary')?.focus({ preventScroll: true });
      });
    };
    // Following the same link twice does not change the hash, so clicks are handled too.
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
      if (link && link.getAttribute('href') === location.hash) reveal();
    };
    reveal();
    addEventListener('hashchange', reveal);
    document.addEventListener('click', onClick);
    return () => {
      removeEventListener('hashchange', reveal);
      document.removeEventListener('click', onClick);
    };
  }, []);
}
