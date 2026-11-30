// A labelled number that counts up: a small label, the big number and a line
// under it, e.g. "Projects completed / 99+ / And counting". Screen readers get
// `spoken` instead of the moving number. The number's size comes from
// `numClassName`, so each page can scale it.

import CountUp, { type CountUpProps } from "./CountUp";

export default function StatCount({
  label,
  sub,
  spoken,
  numClassName = "",
  className = "",
  ...count
}: Omit<CountUpProps, "className"> & {
  label: string;
  /** The line under the number, e.g. "+ GST". */
  sub: string;
  /** What a screen reader says for the number and line, e.g. "99+, and counting". */
  spoken: string;
  numClassName?: string;
  className?: string;
}) {
  return (
    <div className={`stat-count ${className}`.trim()}>
      <p className="eyebrow">{label}</p>
      <p className="sr-only">{spoken}</p>
      <CountUp {...count} className={`stat-count__num ${numClassName}`} />
      <p className="stat-count__sub" aria-hidden="true">
        {sub}
      </p>
    </div>
  );
}
