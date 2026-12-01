// Landing page posts on a schedule. Each entry shares a landing page
// (lib/landing.ts) with its own caption (`social.post`) on the given date.
// Vercel runs app/api/social/scheduled once a day at 20:00 UTC (vercel.json):
// about 9am in New Zealand summer, 8am in winter. It shares whatever is due.
//
// - Dates are New Zealand dates, "YYYY-MM-DD".
// - A missed run catches up for a few days; anything older is ignored, so an
//   old entry never fires months later.
// - The repost rule still applies: a landing page that's been posted in the
//   last six months isn't posted again, so space each page's dates at least
//   six months apart.
// - Test mode (SOCIAL_LIVE unset) writes the captions but posts nothing.

export interface ScheduledShare {
  /** Landing page slug. */
  landing: string;
  /** New Zealand date to post on, "YYYY-MM-DD". */
  on: string;
}

export const SCHEDULE: ScheduledShare[] = [];

/** Days a missed entry is still posted for. */
export const CATCH_UP_DAYS = 3;

/** A date as New Zealand's "YYYY-MM-DD". */
export const nzDay = (d: Date) =>
  d.toLocaleDateString("en-CA", { timeZone: "Pacific/Auckland" });

/** The entries due on `now`'s New Zealand date, or in the days just before. */
export function dueShares(
  now = new Date(),
  schedule: readonly ScheduledShare[] = SCHEDULE,
): ScheduledShare[] {
  const today = nzDay(now);
  const earliest = nzDay(new Date(now.getTime() - CATCH_UP_DAYS * 86_400_000));
  return schedule.filter((s) => s.on >= earliest && s.on <= today);
}
