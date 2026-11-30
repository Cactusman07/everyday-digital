// A case study screenshot that morphs between pages: click a project card
// and its screenshot grows into the case study's header image; go back and
// it shrinks into the card again. Wrap the screenshot's frame (the element
// that clips it), not the <img>, so the rounded corners travel with it.
//
// The name must be unique on a page, so use it once per case study per page.
// Without a slug (a project that isn't a case study) it renders the children
// as they are.
// Styles: app/styles/layout/page-transitions.css (.shot).

import { ViewTransition, type ReactNode } from "react";

export default function ShotTransition({
  slug,
  children,
}: {
  slug?: string;
  children: ReactNode;
}) {
  if (!slug) return children;
  return (
    <ViewTransition name={`shot-${slug}`} share="shot" default="none">
      {children}
    </ViewTransition>
  );
}
