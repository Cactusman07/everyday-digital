"use client";

// A big number that counts up, like "99+" projects completed. The final value
// is rendered on the server and kept in an invisible copy underneath, so the
// box doesn't change width while it counts and readers without JavaScript see
// the real number. It's hidden from screen readers, so put the value in text
// nearby (StatCount does). The suffix ("+") only appears on the final number.
// With reduced motion on, it just shows the final number.
//
//   trigger "view":   counts up once, over a second and a half, when it
//                     scrolls into view.
//   trigger "scroll": follows the scroll position, counting up as it moves
//                     up the screen and back down if you scroll back.

import { useEffect, useRef } from "react";
import {
  clamp,
  onScrollFrame,
  prefersReducedMotion,
  throughViewport,
} from "@/lib/scroll";

const DURATION_MS = 1600;

export interface CountUpProps {
  to: number;
  prefix?: string;
  suffix?: string;
  /** Counts in steps of this size, e.g. 10 for a price. */
  step?: number;
  trigger?: "view" | "scroll";
  className?: string;
}

export default function CountUp({
  to,
  prefix = "",
  suffix = "",
  step = 1,
  trigger = "view",
  className = "",
}: CountUpProps) {
  const live = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = live.current;
    if (!el || prefersReducedMotion()) return;

    const show = (share: number) => {
      const n = Math.round((share * to) / step) * step;
      const text = `${prefix}${n}${n >= to ? suffix : ""}`;
      if (el.textContent !== text) el.textContent = text;
    };
    const showFinal = () => show(1);

    if (trigger === "scroll") {
      const stop = onScrollFrame(() =>
        show(clamp((throughViewport(el) - 0.18) / 0.3)),
      );
      return () => {
        stop();
        showFinal();
      };
    }

    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / DURATION_MS);
          show(1 - (1 - p) ** 3);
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
      showFinal();
    };
  }, [to, prefix, suffix, step, trigger]);

  const final = `${prefix}${to}${suffix}`;
  return (
    <div className={`count-up ${className}`.trim()} aria-hidden="true">
      <span className="count-up__ghost">{final}</span>
      <span ref={live}>{final}</span>
    </div>
  );
}
