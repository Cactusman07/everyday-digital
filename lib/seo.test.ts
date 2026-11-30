import { describe, it, expect } from "vitest";
import { CASE_STUDIES } from "./case-studies";
import { PAGE_CONFIGS } from "./pages";
import { HOME_TITLE, MAX_TITLE_LENGTH, editorSeo, pageMetadata } from "./seo";

describe("pageMetadata", () => {
  it("keeps site name, locale and a default share image on every page", () => {
    const meta = pageMetadata({ title: "About", path: "/about" });
    expect(meta.alternates?.canonical).toBe("/about");
    expect(meta.openGraph).toMatchObject({
      type: "website",
      siteName: "Every Day Digital",
      locale: "en_NZ",
      url: "/about",
    });
    const images = meta.openGraph?.images as { url: string }[];
    expect(images[0].url).toBe("/opengraph-image");
  });

  it("marks posts as articles with their dates", () => {
    const meta = pageMetadata({
      title: "Post",
      path: "/blog/post",
      image: "https://cms.everydaydigital.co.nz/a.jpg",
      article: { publishedTime: "2026-01-01T00:00:00Z", tags: ["SEO"] },
    });
    expect(meta.openGraph).toMatchObject({
      type: "article",
      publishedTime: "2026-01-01T00:00:00Z",
      tags: ["SEO"],
    });
  });

  it("links each indexable page to its Markdown version", () => {
    const types = (path: string, noindex?: boolean) =>
      pageMetadata({ title: "x", path, noindex }).alternates?.types;
    expect(types("/about")).toEqual({ "text/markdown": "/about.md" });
    expect(types("/")).toEqual({ "text/markdown": "/llms.txt" });
    expect(types("/lp/x", true)).toBeUndefined();
  });

  it("sets noindex only when asked", () => {
    expect(pageMetadata({ title: "x", path: "/x" }).robots).toBeUndefined();
    expect(
      pageMetadata({ title: "x", path: "/lp/x", noindex: true }).robots,
    ).toEqual({ index: false, follow: false });
  });
});

describe("editorSeo", () => {
  const post = { title: "Getting Ready for AI Search" };

  it("ignores Yoast's default title and an empty description", () => {
    expect(
      editorSeo({
        ...post,
        seo: {
          title: "Getting Ready for AI Search | Every Day Digital",
          metaDesc: "",
        },
      }),
    ).toEqual({});
  });

  it("uses a title and description the editor wrote, without the brand", () => {
    expect(
      editorSeo({
        ...post,
        seo: {
          title: "AI Search Checklist for NZ Businesses | Every Day Digital",
          metaDesc: "Eight steps to get named by ChatGPT &amp; Google.",
        },
      }),
    ).toEqual({
      title: "AI Search Checklist for NZ Businesses",
      description: "Eight steps to get named by ChatGPT & Google.",
    });
  });

  it("treats curly and straight quotes as the same title", () => {
    expect(
      editorSeo({
        title: "A Bike Shop’s Online Store",
        seo: { title: "A Bike Shop's Online Store | Every Day Digital" },
      }),
    ).toEqual({});
  });

  it("copes with no Yoast data at all", () => {
    expect(editorSeo(post)).toEqual({});
  });
});

describe("search titles written in code", () => {
  const titles = [
    HOME_TITLE,
    ...Object.values(PAGE_CONFIGS).flatMap((p) => p.seo?.title ?? []),
    ...CASE_STUDIES.map((c) => c.searchTitle),
  ];

  it.each(titles)("%s fits in Google with the site name added", (title) => {
    expect(title.length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
  });
});
