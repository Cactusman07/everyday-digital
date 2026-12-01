// Landing page posts on a schedule. Each landing page (lib/landing.ts) is
// shared every three months from its first date, with the next of its
// captions (`social.posts`) each time, so the wording changes; after the last
// caption it starts again from the first. The pages are a week apart, so one
// goes out each week for three weeks, then the usual posts (blog posts and
// projects, as they're published) carry on until the next round.
//
// Vercel runs app/api/social/scheduled once a day at 20:00 UTC (vercel.json):
// about 9am in New Zealand summer, 8am in winter. It shares whatever is due.
//
// - Dates are New Zealand dates, "YYYY-MM-DD", on day 1–28 so every month
//   has them.
// - A missed run catches up for a few days; anything older is skipped.
// - The repost rule still applies, with a two-month gap for landing pages
//   (lib/social/repost.ts), so a repeat run never posts a page twice.
// - Test mode (SOCIAL_LIVE unset) writes the captions but posts nothing.

import { addMonths } from "./repost";

export interface LandingRotation {
  /** Landing page slug. */
  landing: string;
  /** The first New Zealand date it's posted, "YYYY-MM-DD". */
  firstOn: string;
}

/** Months between posts of the same landing page. */
export const EVERY_MONTHS = 3;

export const ROTATION: LandingRotation[] = [
  { landing: "wordpress-website", firstOn: "2026-12-08" },
  { landing: "website-review", firstOn: "2026-12-15" },
  { landing: "online-store", firstOn: "2026-12-22" },
];

/** Days a missed post is still made for. */
export const CATCH_UP_DAYS = 3;

/** A date as New Zealand's "YYYY-MM-DD". */
export const nzDay = (d: Date) =>
  d.toLocaleDateString("en-CA", { timeZone: "Pacific/Auckland" });

/** The `round`th date (0 = the first) a rotation posts on. */
export function roundDate(r: LandingRotation, round: number): string {
  const first = new Date(`${r.firstOn}T00:00:00Z`);
  return addMonths(first, round * EVERY_MONTHS)
    .toISOString()
    .slice(0, 10);
}

/** A landing page post that's due, and which round it is (picks the caption). */
export interface DueShare {
  landing: string;
  on: string;
  round: number;
}

/** The posts due on `now`'s New Zealand date, or in the days just before. */
export function dueShares(
  now = new Date(),
  rotation: readonly LandingRotation[] = ROTATION,
): DueShare[] {
  const today = nzDay(now);
  const earliest = nzDay(new Date(now.getTime() - CATCH_UP_DAYS * 86_400_000));
  const due: DueShare[] = [];
  for (const r of rotation)
    for (let round = 0; ; round++) {
      const on = roundDate(r, round);
      if (on > today) break;
      if (on >= earliest) due.push({ landing: r.landing, on, round });
    }
  return due;
}
