"use client";

// A big number that counts up, like "99+" projects completed. The final value
// is rendered on the server and kept in an invisible copy underneath, so the
// box doesn't change width while it counts and readers without JavaScript see
// the real number. It's hidden from screen readers, so put the value in text
// nearby (StatCount does). The suffix ("+") only appears on the final number.
// With reduced motion on, it just shows the final number.
//
// It follows the scroll position: counting up as it moves up the screen, and
// back down if you scroll back.

import { useEffect, useRef } from "react";
import {
  clamp,
  onScrollFrame,
  prefersReducedMotion,
  throughViewport,
} from "@/lib/scroll";

export interface CountUpProps {
  to: number;
  prefix?: string;
  suffix?: string;
  /** Counts in steps of this size, e.g. 10 for a price. */
  step?: number;
  className?: string;
}

export default function CountUp({
  to,
  prefix = "",
  suffix = "",
  step = 1,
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
    const stop = onScrollFrame(() =>
      show(clamp((throughViewport(el) - 0.18) / 0.3)),
    );
    return () => {
      stop();
      show(1);
    };
  }, [to, prefix, suffix, step]);

  const final = `${prefix}${to}${suffix}`;
  return (
    <div className={`count-up ${className}`.trim()} aria-hidden="true">
      <span className="count-up__ghost">{final}</span>
      <span ref={live}>{final}</span>
    </div>
  );
}
