import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { POST } = await import("./route");

const SECRET = "social-secret";
const fetchSpy = vi.spyOn(globalThis, "fetch");

function req(body: unknown, secret?: string) {
  return new Request("http://localhost/api/social", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(secret ? { authorization: `Bearer ${secret}` } : {}),
    },
    body: JSON.stringify(body),
  }) as unknown as import("next/server").NextRequest;
}

const post = {
  type: "post",
  title: "New article",
  url: "https://everydaydigital.co.nz/blog/new-article",
};

describe("POST /api/social", () => {
  beforeEach(() => {
    vi.stubEnv("SOCIAL_WEBHOOK_SECRET", SECRET);
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("SOCIAL_LIVE", "");
    fetchSpy.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("returns 500 when the secret isn't configured", async () => {
    vi.stubEnv("SOCIAL_WEBHOOK_SECRET", "");
    expect((await POST(req(post, SECRET))).status).toBe(500);
  });

  it("rejects a wrong secret", async () => {
    expect((await POST(req(post, "nope"))).status).toBe(401);
  });

  it("rejects a payload without a valid type", async () => {
    const res = await POST(req({ ...post, type: "page" }, SECRET));
    expect(res.status).toBe(400);
  });

  it("in test mode, writes captions but posts nothing", async () => {
    const res = await POST(req(post, SECRET));
    const json = await res.json();
    expect(json).toMatchObject({ ok: true, dryRun: true, aiCaptions: false });
    expect(json.captions.facebook).toMatch(/^New on the blog: New article/);
    const notSetUp = { ok: false, skipped: "not set up" };
    expect(json.results).toEqual({
      facebook: notSetUp,
      instagram: notSetUp,
      linkedin: notSetUp,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("tags links and adds the matching landing page", async () => {
    const res = await POST(
      req(
        { ...post, title: "Our new Shopify store", tags: ["ECommerce"] },
        SECRET,
      ),
    );
    const json = await res.json();
    expect(json.landing).toBe("online-store");
    expect(json.captions.facebook).toMatch(
      /\/blog\/new-article\?utm_source=facebook&utm_medium=social&utm_campaign=blog-new-article\n\nPlanning an online store\? .+\/lp\/online-store\?utm_source=facebook&.+&utm_content=landing-page$/,
    );
  });

  it("shares a landing page by its slug, with the caption asked for", async () => {
    const json = await (
      await POST(req({ type: "landing", landing: "website-review" }, SECRET))
    ).json();
    expect(json.landing).toBeNull();
    expect(json.captions.linkedin).toMatch(/^Is your website bringing in/);
    const third = await (
      await POST(
        req({ type: "landing", landing: "website-review", variant: 2 }, SECRET),
      )
    ).json();
    expect(third.captions.linkedin).toMatch(/^Can ChatGPT, Gemini/);
    expect(
      (await POST(req({ type: "landing", landing: "nope" }, SECRET))).status,
    ).toBe(400);
  });

  describe("with Facebook set up", () => {
    beforeEach(() => {
      vi.stubEnv("FB_PAGE_ID", "123");
      vi.stubEnv("FB_PAGE_TOKEN", "page-token");
    });
    /** The Page's recent posts, as the repost check reads them. */
    const pagePosts = (data: unknown[] = []) => Response.json({ data });

    it("in test mode, checks the token read-only and posts nothing", async () => {
      fetchSpy
        .mockResolvedValueOnce(pagePosts())
        .mockResolvedValueOnce(
          Response.json({ id: "123", name: "Every Day Digital" }),
        );
      const json = await (await POST(req(post, SECRET))).json();
      expect(json.results.facebook).toEqual({
        ok: false,
        skipped: "ready (Every Day Digital), not posted (test mode)",
      });
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      const [postsUrl] = fetchSpy.mock.calls[0];
      expect(String(postsUrl)).toMatch(/\/123\/posts\?/);
      const [nameUrl, init] = fetchSpy.mock.calls[1];
      expect(String(nameUrl)).toMatch(/\/123\?fields=name$/);
      expect(init?.method).toBeUndefined();
      // The token travels in a header, never in a URL
      expect(new Headers(init?.headers).get("authorization")).toBe(
        "Bearer page-token",
      );
      for (const [url] of fetchSpy.mock.calls)
        expect(String(url)).not.toContain("page-token");
    });

    it("in test mode, reports a bad token", async () => {
      fetchSpy
        .mockResolvedValueOnce(pagePosts())
        .mockResolvedValueOnce(
          Response.json(
            { error: { message: "Error validating access token" } },
            { status: 400 },
          ),
        );
      const json = await (await POST(req(post, SECRET))).json();
      expect(json.results.facebook).toEqual({
        ok: false,
        error: "token check failed: Error validating access token",
      });
    });

    it("doesn't post an item that was posted in the last six months", async () => {
      vi.stubEnv("SOCIAL_LIVE", "1");
      fetchSpy.mockResolvedValueOnce(
        pagePosts([
          {
            created_time: new Date().toISOString(),
            message: `New on the blog: New article\n\n${post.url}`,
          },
        ]),
      );
      const json = await (await POST(req(post, SECRET))).json();
      expect(json.dryRun).toBe(false);
      for (const channel of ["facebook", "instagram", "linkedin"])
        expect(json.results[channel].skipped).toMatch(
          /^already posted .+; can be posted again from /,
        );
      // Only the read of recent posts: nothing was posted
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it("posts nothing if recent posts can't be checked", async () => {
      vi.stubEnv("SOCIAL_LIVE", "1");
      fetchSpy.mockResolvedValueOnce(
        Response.json({ error: { message: "Rate limited" } }, { status: 429 }),
      );
      const json = await (await POST(req(post, SECRET))).json();
      expect(json.results.facebook.error).toMatch(
        /couldn't check for recent posts.*Rate limited/,
      );
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  });
});
