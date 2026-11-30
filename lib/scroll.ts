// Browser-only scroll and motion helpers for the client components' effects.

/** Media query for visitors who ask for reduced motion. */
export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/**
 * Calls `frame` at most once per animation frame while the page scrolls or
 * resizes, and once straight away.
 *
 * @returns A cleanup function that removes the listeners and any pending frame.
 */
export function onScrollFrame(frame: () => void): () => void {
  let raf = 0;
  const schedule = () => {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        frame();
      });
  };
  frame();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  return () => {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    if (raf) cancelAnimationFrame(raf);
  };
}

/** Limits `v` to the range [min, max]. */
export const clamp = (v: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, v));

/**
 * How far `el` has travelled through the viewport: 0 as its top enters at
 * the bottom, 1 as its bottom leaves at the top.
 */
export function throughViewport(el: Element): number {
  const r = el.getBoundingClientRect();
  return clamp((window.innerHeight - r.top) / (window.innerHeight + r.height));
}

/** Whether the visitor has asked for less motion. */
export const prefersReducedMotion = () =>
  window.matchMedia(REDUCED_MOTION).matches;
