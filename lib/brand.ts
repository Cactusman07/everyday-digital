// Brand accents shared across the site. The colours themselves belong to the
// services (./services.ts).

import { HERO_COLOURS } from "./services";

/** A stable accent for any string: the same text always gets the same colour. */
export function accentFor(text: string): string {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return HERO_COLOURS[h % HERO_COLOURS.length];
}

/** The accent at position `i`, cycling through the palette. */
export const accentAt = (i: number) => HERO_COLOURS[i % HERO_COLOURS.length];

/**
 * Number of full-screen gradient layers behind the hero (#background1–6 in
 * app/layout.tsx, coloured in app/styles/layout/backgrounds.css) that
 * HeroWordCycle cross-fades.
 */
export const HERO_GRADIENT_LAYERS = 6;
