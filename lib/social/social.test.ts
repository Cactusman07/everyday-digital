import { describe, expect, it } from "vitest";
import { captionLead, fallbackCaptions, parseCaptions } from "./captions";
import { toLinkedInCommentary } from "./channels";
import { parseSharePayload } from "./types";
import { absoluteUrl } from "../site";

const valid = {
  type: "post",
  title: " New article ",
  url: "https://everydaydigital.co.nz/blog/new-article",
  tags: ["SEO", 3],
};

describe("parseSharePayload", () => {
  it("accepts a post or project and tidies the fields", () => {
    expect(parseSharePayload(valid)).toMatchObject({
      type: "post",
      title: "New article",
      tags: ["SEO"],
    });
    expect(parseSharePayload({ ...valid, type: "Projects" }).type).toBe(
      "project",
    );
  });

  it("only ever links to this site, and caps the prompt fields", () => {
    const parsed = parseSharePayload({
      ...valid,
      url: "https://evil.example/blog/new-article",
      text: "x".repeat(10_000),
    });
    expect(parsed.url).toBe(absoluteUrl("/blog/new-article"));
    expect(parsed.text).toHaveLength(4000);
  });

  it.each([
    [{ ...valid, type: undefined }, /type/],
    [{ ...valid, type: "page" }, /type/],
    [{ ...valid, title: "" }, /title/],
    [{ ...valid, url: "/blog/x" }, /url/],
    [null, /object/],
  ])("rejects %j", (body, error) => {
    expect(() => parseSharePayload(body)).toThrow(error);
  });
});

describe("captions", () => {
  it("words the fallback by type", () => {
    const post = parseSharePayload(valid);
    const project = parseSharePayload({ ...valid, type: "project" });
    expect(fallbackCaptions(post).facebook).toMatch(/^New on the blog/);
    expect(fallbackCaptions(project).facebook).toMatch(/^New project/);
  });

  it("drops WordPress's […] and keeps long summaries to whole sentences", () => {
    const auto = parseSharePayload({
      ...valid,
      excerpt: "A short summary of the post […]",
    });
    expect(captionLead(auto)).toBe("A short summary of the post");

    const sentence =
      "This sentence is about seventy characters long, give or take a few. ";
    const long = parseSharePayload({ ...valid, excerpt: sentence.repeat(6) });
    const lead = captionLead(long);
    expect(lead.length).toBeLessThanOrEqual(280);
    expect(lead).toMatch(/few\.$/);
  });

  it("leaves the summary out when there isn't one", () => {
    const bare = parseSharePayload({ ...valid, excerpt: "", text: "" });
    expect(fallbackCaptions(bare).facebook).toBe(
      `New on the blog: ${bare.title}\n\n${bare.url}`,
    );
  });

  it("requires all three captions", () => {
    expect(() => parseCaptions('{"linkedin":"a","facebook":"b"}')).toThrow(
      /instagram/,
    );
    expect(
      parseCaptions('{"linkedin":"a","facebook":"b","instagram":"c"}'),
    ).toEqual({ linkedin: "a", facebook: "b", instagram: "c" });
  });
});

describe("toLinkedInCommentary", () => {
  it("makes hashtags clickable and escapes other markup", () => {
    expect(toLinkedInCommentary("Speed (really) matters #webdesign #NZ")).toBe(
      String.raw`Speed \(really\) matters {hashtag|\#|webdesign} {hashtag|\#|NZ}`,
    );
  });
});
