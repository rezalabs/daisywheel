/** Script-driven motion asks here first; CSS motion is switched off by the
 *  reduced-motion block in global.css. */
export function prefersReducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Options for `animate:flip` when entries or sections change places.
 *  Matches --duration-feed and --ease-feed in global.css. */
export function shuffle(): { duration: number; easing: (t: number) => number } {
  return { duration: prefersReducedMotion() ? 0 : 220, easing: (t) => 1 - (1 - t) ** 3 };
}
