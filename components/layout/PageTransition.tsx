"use client";

// Page-to-page motion for every page under app/(site): the old page fades
// out and the new one rises in. React's <ViewTransition> drives the
// browser's View Transitions API; browsers without it swap pages as before,
// and reduced-motion users get an instant swap. The animations are in
// app/styles/layout/page-transitions.css.
//
// Keyed by path so every navigation is one page leaving and another
// arriving, even between pages that share a layout (/projects and
// /projects/x). Named screenshots inside (ShotTransition) morph on top.

import { usePathname } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";

export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <ViewTransition
      key={pathname}
      enter="page-in"
      exit="page-out"
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
