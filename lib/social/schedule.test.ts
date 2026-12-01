import { describe, expect, it } from "vitest";
import { getLandingPage } from "../landing";
import { landingCaptions } from "./landing-links";
import { LANDING_REPOST_MONTHS } from "./repost";
import {
  EVERY_MONTHS,
  ROTATION,
  dueShares,
  nzDay,
  roundDate,
} from "./schedule";
import { landingPayload } from "./types";

const rotation = [
  { landing: "wordpress-website", firstOn: "2026-12-08" },
  { landing: "website-review", firstOn: "2026-12-15" },
];
/** 9am on a New Zealand date, which is still the day before in UTC. */
const nzMorning = (day: string) => {
  const d = new Date(`${day}T20:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d;
};

describe("dueShares", () => {
  it("uses the New Zealand date", () => {
    expect(nzDay(nzMorning("2026-12-08"))).toBe("2026-12-08");
  });

  it("posts each page every three months, with the round for its caption", () => {
    expect(dueShares(nzMorning("2026-12-08"), rotation)).toEqual([
      { landing: "wordpress-website", on: "2026-12-08", round: 0 },
    ]);
    expect(dueShares(nzMorning("2027-03-15"), rotation)).toEqual([
      { landing: "website-review", on: "2027-03-15", round: 1 },
    ]);
    expect(dueShares(nzMorning("2027-12-08"), rotation)).toEqual([
      { landing: "wordpress-website", on: "2027-12-08", round: 4 },
    ]);
  });

  it("catches up on a missed day, but not after three days", () => {
    expect(dueShares(nzMorning("2026-12-11"), rotation)).toHaveLength(1);
    expect(dueShares(nzMorning("2026-12-12"), rotation)).toEqual([]);
  });

  it("posts nothing before a page's first date or between rounds", () => {
    expect(dueShares(nzMorning("2026-12-01"), rotation)).toEqual([]);
    expect(dueShares(nzMorning("2027-01-20"), rotation)).toEqual([]);
  });
});

describe("ROTATION", () => {
  it("lists real landing pages on days every month has", () => {
    for (const r of ROTATION) {
      expect(getLandingPage(r.landing), r.landing).toBeDefined();
      expect(r.firstOn).toMatch(/^\d{4}-\d{2}-(0[1-9]|1\d|2[0-8])$/);
      expect(roundDate(r, 1)).toBe(
        `${roundDate(r, 1).slice(0, 8)}${r.firstOn.slice(8)}`,
      );
    }
  });

  it("leaves the repost rule room to post each round", () => {
    expect(LANDING_REPOST_MONTHS).toBeLessThan(EVERY_MONTHS);
  });

  it("uses a different caption each round until they run out", () => {
    for (const r of ROTATION) {
      const { posts } = getLandingPage(r.landing)!.social;
      const captions = posts.map(
        (_, round) =>
          landingCaptions(landingPayload(r.landing, round)).facebook,
      );
      expect(new Set(captions).size).toBe(posts.length);
      expect(landingPayload(r.landing, posts.length).variant).toBe(0);
    }
  });
});
