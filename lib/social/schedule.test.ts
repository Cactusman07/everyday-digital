import { describe, expect, it } from "vitest";
import { getLandingPage } from "../landing";
import { addMonths, REPOST_AFTER_MONTHS } from "./repost";
import { SCHEDULE, dueShares, nzDay } from "./schedule";

describe("dueShares", () => {
  const schedule = [
    { landing: "online-store", on: "2026-12-10" },
    { landing: "website-review", on: "2026-12-07" },
    { landing: "wordpress-website", on: "2026-12-06" },
  ];
  // 9am on 10 Dec in New Zealand is still 9 Dec in UTC
  const nzMorning = new Date("2026-12-09T20:00:00Z");

  it("uses the New Zealand date", () => {
    expect(nzDay(nzMorning)).toBe("2026-12-10");
  });

  it("returns today's entries and catches up on the last three days", () => {
    expect(dueShares(nzMorning, schedule).map((s) => s.landing)).toEqual([
      "online-store",
      "website-review",
    ]);
  });

  it("ignores future entries", () => {
    expect(dueShares(new Date("2026-12-04T20:00:00Z"), schedule)).toEqual([]);
  });
});

describe("SCHEDULE", () => {
  it("only lists real landing pages and valid dates", () => {
    for (const s of SCHEDULE) {
      expect(getLandingPage(s.landing), s.landing).toBeDefined();
      expect(s.on).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(s.on))).toBe(false);
    }
  });

  it("spaces each page six months apart, or the repost rule would skip it", () => {
    for (const a of SCHEDULE)
      for (const b of SCHEDULE)
        if (a !== b && a.landing === b.landing && a.on <= b.on)
          expect(
            nzDay(
              addMonths(new Date(`${a.on}T00:00:00Z`), REPOST_AFTER_MONTHS),
            ) <= b.on,
            `${a.landing} on ${a.on} and ${b.on}`,
          ).toBe(true);
  });
});
