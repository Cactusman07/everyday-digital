"use client";

// "What we build with": a row of logo tiles and a row of names that slide in
// opposite directions as the page scrolls. Self-contained, so any page can
// drop it in. lib/tools.ts lists the tools and says which brands get a logo.
// Each row holds its set twice (the logos four times, as there are only
// three), so it loops without a gap. With reduced motion on, it stays still.

import Image from "next/image";
import { useEffect, useId, useRef } from "react";
import { onScrollFrame, prefersReducedMotion } from "@/lib/scroll";
import { TOOL_LOGOS, TOOL_NAMES } from "@/lib/tools";

/** How far the rows move for each pixel scrolled. */
const SPEED = 0.45;

export default function ToolsBand({ className = "" }: { className?: string }) {
  const headingId = useId();
  const logoRow = useRef<HTMLDivElement>(null);
  const nameRow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const rows = [
      { el: logoRow.current, dir: 1 },
      { el: nameRow.current, dir: -1 },
    ];
    // Half a row is one full set, so moving that far looks like not moving.
    // Fonts and images change the widths, so measure again when they load.
    let half: number[] = [];
    const measure = () => {
      half = rows.map(({ el }) => (el?.scrollWidth ?? 0) / 2);
    };
    measure();
    const stop = onScrollFrame(() => {
      const y = window.scrollY;
      rows.forEach(({ el, dir }, i) => {
        const w = half[i] || 1;
        const x = (((y * SPEED * dir) % w) + w) % w;
        if (el) el.style.transform = `translateX(${-x}px)`;
      });
    });
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    document.fonts?.ready.then(measure);
    return () => {
      stop();
      window.removeEventListener("resize", measure);
      window.removeEventListener("load", measure);
    };
  }, []);

  const logos = [...TOOL_LOGOS, ...TOOL_LOGOS, ...TOOL_LOGOS, ...TOOL_LOGOS];
  const names = [...TOOL_NAMES, ...TOOL_NAMES];
  return (
    <section
      className={`tools-band ${className}`.trim()}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="eyebrow tools-band__h">
        What we build with
      </h2>
      <p className="sr-only">
        {[...TOOL_LOGOS.map((l) => l.name), ...TOOL_NAMES].join(", ")}.
      </p>
      <div
        ref={logoRow}
        className="tools-band__row tools-band__row--logos"
        aria-hidden="true"
      >
        {logos.map((l, i) => (
          <span key={i} className={`tools-band__tile is-${l.shape}`}>
            <Image
              src={l.src}
              alt={`${l.name} logo`}
              width={l.width}
              height={l.height}
              sizes="240px"
              unoptimized={l.src.endsWith(".svg")}
            />
          </span>
        ))}
      </div>
      <div
        ref={nameRow}
        className="tools-band__row tools-band__row--names"
        aria-hidden="true"
      >
        {names.map((n, i) => (
          <span key={i}>
            {n}
            <i>✳</i>
          </span>
        ))}
      </div>
      <p className="tools-band__note">
        Names and logos belong to their owners.
      </p>
    </section>
  );
}
