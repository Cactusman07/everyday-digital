import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/social/schedule", async (original) => ({
  ...(await original<typeof import("@/lib/social/schedule")>()),
  dueShares: () => [
    { landing: "online-store", on: "2027-03-22", round: 1 },
    { landing: "gone", on: "2027-03-22", round: 0 },
  ],
}));

const { GET } = await import("./route");

const fetchSpy = vi.spyOn(globalThis, "fetch");

const req = (secret?: string) =>
  new Request("http://localhost/api/social/scheduled", {
    headers: secret ? { authorization: `Bearer ${secret}` } : {},
  }) as unknown as import("next/server").NextRequest;

describe("GET /api/social/scheduled", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "cron-secret");
    vi.stubEnv("SOCIAL_LIVE", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    fetchSpy.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("refuses to run without CRON_SECRET, or with the wrong one", async () => {
    expect((await GET(req("cron-secret"))).status).toBe(200);
    expect((await GET(req("nope"))).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "");
    expect((await GET(req())).status).toBe(500);
  });

  it("shares each landing page that's due, and reports one that's gone", async () => {
    const json = await (await GET(req("cron-secret"))).json();
    expect(json.shared).toHaveLength(2);
    expect(json.shared[0]).toMatchObject({ ok: true, dryRun: true });
    // The second round's caption, and its wording tagged on the link
    expect(json.shared[0].captions.facebook).toMatch(
      /^Shopify or WooCommerce\?[\s\S]+\/lp\/online-store\?utm_source=facebook&utm_medium=social&utm_campaign=lp-online-store&utm_content=wording-2$/,
    );
    expect(json.shared[1]).toEqual({
      ok: false,
      error: 'gone: no landing page "gone"',
    });
  });
});
