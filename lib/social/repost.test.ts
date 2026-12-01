import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { graphUrl } from "./channels";
import { addMonths, lastPosted, linkKey, repostBlock } from "./repost";

const fetchSpy = vi.spyOn(globalThis, "fetch");
const URL_ = "https://everydaydigital.co.nz/blog/new-article";
const NOW = new Date("2026-11-29T10:00:00Z");

describe("linkKey", () => {
  it("ignores scheme, www, query, fragment and trailing slash", () => {
    expect(linkKey("http://www.EveryDayDigital.co.nz/blog/x/?utm=1#top")).toBe(
      "everydaydigital.co.nz/blog/x",
    );
  });

  it("unwraps Facebook's outbound link wrapper", () => {
    const wrapped = `https://l.facebook.com/l.php?u=${encodeURIComponent(URL_)}&h=abc`;
    expect(linkKey(wrapped)).toBe(linkKey(URL_));
  });

  it("returns undefined for something that isn't a URL", () => {
    expect(linkKey("not a url")).toBeUndefined();
  });
});

describe("addMonths", () => {
  it("moves by calendar months", () => {
    expect(addMonths(NOW, 6).toISOString()).toBe("2027-05-29T10:00:00.000Z");
    expect(addMonths(NOW, -6).toISOString()).toBe("2026-05-29T10:00:00.000Z");
  });
});

describe("lastPosted", () => {
  beforeEach(() => {
    vi.stubEnv("FB_PAGE_ID", "123");
    vi.stubEnv("FB_PAGE_TOKEN", "page-token");
    fetchSpy.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("finds the latest post with the link, in its text or link preview", async () => {
    fetchSpy.mockResolvedValueOnce(
      Response.json({
        data: [
          {
            created_time: "2026-11-20T00:00:00+0000",
            message: "Something else",
          },
          {
            created_time: "2026-10-01T00:00:00+0000",
            attachments: { data: [{ unshimmed_url: `${URL_}/` }] },
          },
        ],
      }),
    );
    expect((await lastPosted(URL_, NOW))?.toISOString()).toBe(
      "2026-10-01T00:00:00.000Z",
    );
    // Only the last six months are asked for
    const since = Math.floor(addMonths(NOW, -6).getTime() / 1000);
    expect(String(fetchSpy.mock.calls[0][0])).toContain(`since=${since}`);
  });

  it("counts tagged links, but not the landing page line under another post", async () => {
    const LP = "https://everydaydigital.co.nz/lp/online-store";
    const lpLine = `${LP}?utm_source=facebook&utm_medium=social&utm_campaign=blog-x&utm_content=landing-page`;
    fetchSpy.mockImplementation(async () =>
      Response.json({
        data: [
          {
            created_time: "2026-11-20T00:00:00+0000",
            message: `New on the blog: X\n\n${URL_}?utm_source=facebook\n\nPlanning an online store? ${lpLine}`,
          },
        ],
      }),
    );
    // The post's own (tagged) link counts as posted
    expect(await lastPosted(URL_, NOW)).toBeInstanceOf(Date);
    // The landing page under it doesn't, here or through Facebook's wrapper
    expect(await lastPosted(LP, NOW)).toBeUndefined();
    fetchSpy.mockImplementation(async () =>
      Response.json({
        data: [
          {
            created_time: "2026-11-20T00:00:00+0000",
            message: `https://l.facebook.com/l.php?u=${encodeURIComponent(lpLine)}`,
          },
        ],
      }),
    );
    expect(await lastPosted(LP, NOW)).toBeUndefined();
  });

  it("follows the next page, but only on the Graph API", async () => {
    const next = `${graphUrl()}/page/posts?after=abc`;
    fetchSpy
      .mockResolvedValueOnce(Response.json({ data: [], paging: { next } }))
      .mockResolvedValueOnce(
        Response.json({
          data: [{ created_time: "2026-09-01T00:00:00+0000", message: URL_ }],
        }),
      );
    expect(await lastPosted(URL_, NOW)).toBeInstanceOf(Date);
    expect(String(fetchSpy.mock.calls[1][0])).toBe(next);

    // The next URL carries the token, so another host is never fetched
    fetchSpy.mockReset();
    fetchSpy.mockResolvedValueOnce(
      Response.json({ data: [], paging: { next: "https://evil.example/x" } }),
    );
    expect(await lastPosted(URL_, NOW)).toBeUndefined();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("returns undefined when it wasn't posted, or Facebook isn't set up", async () => {
    fetchSpy.mockResolvedValueOnce(Response.json({ data: [] }));
    expect(await lastPosted(URL_, NOW)).toBeUndefined();
    vi.stubEnv("FB_PAGE_TOKEN", "");
    expect(await lastPosted(URL_, NOW)).toBeUndefined();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe("repostBlock", () => {
  beforeEach(() => {
    vi.stubEnv("FB_PAGE_ID", "123");
    vi.stubEnv("FB_PAGE_TOKEN", "page-token");
    fetchSpy.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("says when it was posted and when it can be posted again", async () => {
    fetchSpy.mockResolvedValueOnce(
      Response.json({
        data: [{ created_time: "2026-11-12T00:00:00+0000", message: URL_ }],
      }),
    );
    expect(await repostBlock(URL_, NOW)).toEqual({
      ok: false,
      skipped:
        "already posted 12 Nov 2026; can be posted again from 12 May 2027",
    });
  });

  it("lets it through when it hasn't been posted recently", async () => {
    fetchSpy.mockResolvedValueOnce(Response.json({ data: [] }));
    expect(await repostBlock(URL_, NOW)).toBeUndefined();
  });
});
