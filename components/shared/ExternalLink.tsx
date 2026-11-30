// A link that opens in a new tab, and says so to screen readers.

import type { ComponentProps } from "react";

const NEW_TAB = " (opens in a new tab)";

export default function ExternalLink({
  rel,
  children,
  "aria-label": label,
  ...props
}: ComponentProps<"a">) {
  return (
    <a
      {...props}
      target="_blank"
      rel={rel ? `${rel} noopener noreferrer` : "noopener noreferrer"}
      aria-label={label && label + NEW_TAB}
    >
      {children}
      {!label && <span className="sr-only">{NEW_TAB}</span>}
    </a>
  );
}
