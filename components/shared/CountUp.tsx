"use client";

// A big number that counts up, like "99+" projects completed. The final value
// is rendered on the server and kept in an invisible copy underneath, so the
// box doesn't change width while it counts and readers without JavaScript see
// the real number. It's hidden from screen readers, so put the value in text
// nearby. The suffix ("+") only appears on the final number.
//
//   trigger "view":   counts up by itself, once, when it scrolls into view
//                     (landing pages).
//   trigger "scroll": the home page's scroll effects drive it through its
//                     data attributes (HomeScrollEffects).

import { useEffect, useRef } from "react";

const DURATION_MS = 1600;

export default function CountUp({
  to,
  prefix = "",
  suffix = "",
  step = 1,
  trigger = "view",
  className = "",
}: {
  to: number;
  prefix?: string;
  suffix?: string;
  /** Counts in steps of this size, e.g. 10 for a price. */
  step?: number;
  trigger?: "view" | "scroll";
  className?: string;
}) {
  const live = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = live.current;
    if (trigger !== "view" || !el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const show = (n: number) => {
      el.textContent = `${prefix}${n}${n >= to ? suffix : ""}`;
    };
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / DURATION_MS);
          const eased = 1 - (1 - p) ** 3;
          show(Math.round((eased * to) / step) * step);
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    show(0);
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = `${prefix}${to}${suffix}`;
    };
  }, [to, prefix, suffix, step, trigger]);

  const final = `${prefix}${to}${suffix}`;
  const driven =
    trigger === "scroll"
      ? {
          "data-dive-count": to,
          "data-prefix": prefix,
          "data-suffix": suffix,
          "data-step": step,
        }
      : {};
  return (
    <div className={`count-up ${className}`.trim()} aria-hidden="true">
      <span className="count-up__ghost">{final}</span>
      <span ref={live} {...driven}>
        {final}
      </span>
    </div>
  );
}
