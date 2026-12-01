import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LANDING_PAGES } from "../landing";
import { fallbackCaptions } from "./captions";
import { addLinks, landingFor, matchLanding } from "./landing-links";
import { landingPayload, parseSharePayload } from "./types";
import { utmCampaign, withUtm } from "./utm";

const SITE = "https://everydaydigital.co.nz";

/** A blog post as WordPress sends it. */
const blog = (fields: Record<string, unknown>) =>
  parseSharePayload({
    type: "post",
    title: "A post",
    url: `${SITE}/blog/a-post`,
    ...fields,
  });

describe("matchLanding", () => {
  // Real posts and projects, with the page each should point to
  it.each([
    [
      "online-store",
      {
        title: "Connecting a Bike Shop's Point-of-Sale to Its Online Store",
        excerpt:
          "How we rebuilt Ride Rotorua Store's online shop on WooCommerce",
        tags: ["ECommerce", "Integration", "WooCommerce", "WordPress"],
      },
    ],
    [
      "website-review",
      {
        title:
          "Tuning Up NZ In Pictures: Faster, Easier to Find, and Ready for AI Search",
        excerpt:
          "We went back through the NZ In Pictures website to make it faster",
        tags: [
          "ECommerce",
          "SEO",
          "Web Performance",
          "Website",
          "WooCommerce",
          "WordPress",
        ],
      },
    ],
    [
      "website-review",
      {
        title:
          "Getting Your Website Ready for AI Search: The Complete Checklist",
        excerpt:
          "Getting named in ChatGPT, Google AI Overviews, Gemini and Perplexity",
        tags: [
          "AI",
          "AI Search",
          "ECommerce",
          "SEO",
          "Shopify",
          "Website",
          "WooCommerce",
        ],
      },
    ],
    [
      "wordpress-website",
      {
        title:
          "NZ In Pictures — Designing a Website Where the Photography Does the Talking",
        excerpt: "A WooCommerce / WordPress build",
        tags: [
          "Design",
          "ECommerce",
          "SEO",
          "Website",
          "WooCommerce",
          "WordPress",
        ],
      },
    ],
    [
      "online-store",
      {
        title: "Home Office Space",
        excerpt: "Home Office Space – an eCommerce and Automation build.",
        tags: [
          "Automation",
          "Design",
          "ECommerce",
          "SEO",
          "Shopify",
          "Website",
        ],
      },
    ],
  ])("points to %s: %j", (slug, fields) => {
    expect(matchLanding(blog(fields))?.slug).toBe(slug);
  });

  it("leaves out posts that aren't about a landing page's subject", () => {
    const portal = blog({
      title: "Building a Custom Operations Portal for Plow Foods",
      excerpt: "Integrating a custom operations portal into MYOB AccountRight",
      tags: ["Automation", "Azure", "Custom Build", "Portal", "React"],
    });
    expect(matchLanding(portal)).toBeUndefined();
    // One passing mention isn't enough
    expect(
      matchLanding(blog({ text: "We also built a website." })),
    ).toBeUndefined();
  });
});

describe("landingFor", () => {
  const store = { title: "Our new Shopify store", tags: ["ECommerce"] };

  it("uses WordPress's choice, or none", () => {
    expect(
      landingFor(blog({ ...store, landing: "website-review" }))?.slug,
    ).toBe("website-review");
    expect(landingFor(blog({ ...store, landing: "none" }))).toBeUndefined();
  });

  it("matches the subject when the choice is automatic or unknown", () => {
    for (const landing of ["auto", undefined, "not-a-page"])
      expect(landingFor(blog({ ...store, landing }))?.slug).toBe(
        "online-store",
      );
  });

  it("never adds a second landing page to a landing page", () => {
    expect(landingFor(landingPayload("online-store"))).toBeUndefined();
  });
});

describe("addLinks", () => {
  const p = blog({ title: "Our new Shopify store", tags: ["ECommerce"] });
  const captions = addLinks(fallbackCaptions(p), p);

  it("tags the item's link for each channel", () => {
    expect(captions.facebook).toContain(
      `${SITE}/blog/a-post?utm_source=facebook&utm_medium=social&utm_campaign=blog-a-post`,
    );
    expect(captions.linkedin).toContain(
      `Read it here: ${SITE}/blog/a-post?utm_source=linkedin&utm_medium=social&utm_campaign=blog-a-post`,
    );
    // No untagged copy of the link is left
    expect(captions.facebook).not.toMatch(/\/blog\/a-post(\s|$)/);
  });

  it("ends Facebook and LinkedIn with the landing page line", () => {
    for (const channel of ["facebook", "linkedin"] as const)
      expect(captions[channel]).toMatch(
        new RegExp(
          `\\n\\nPlanning an online store\\? .+ ${SITE}/lp/online-store\\?utm_source=${channel}&utm_medium=social&utm_campaign=blog-a-post&utm_content=landing-page$`,
        ),
      );
  });

  it("leaves Instagram, which can't hold links, alone", () => {
    expect(captions.instagram).toBe(fallbackCaptions(p).instagram);
  });

  it("shares a landing page with its own caption and tagged link", () => {
    const lp = landingPayload("website-review");
    const c = addLinks(fallbackCaptions(lp), lp);
    expect(c.facebook).toMatch(/^Is your website bringing in the enquiries/);
    expect(c.facebook).toMatch(
      /\/lp\/website-review\?utm_source=facebook&utm_medium=social&utm_campaign=lp-website-review&utm_content=wording-1$/,
    );
  });
});

describe("utm", () => {
  it("names the campaign after what was shared", () => {
    expect(utmCampaign(blog({}))).toBe("blog-a-post");
    expect(
      utmCampaign(
        parseSharePayload({
          type: "project",
          title: "P",
          url: `${SITE}/projects/rs-painting`,
        }),
      ),
    ).toBe("project-rs-painting");
    expect(utmCampaign(landingPayload("online-store"))).toBe("lp-online-store");
  });

  it("keeps the page's own query string", () => {
    expect(withUtm(`${SITE}/blog/x?page=2`, "facebook", blog({}))).toBe(
      `${SITE}/blog/x?page=2&utm_source=facebook&utm_medium=social&utm_campaign=blog-a-post`,
    );
  });
});

describe("landing pages", () => {
  it("each has several social captions and a call to action", () => {
    for (const page of LANDING_PAGES) {
      expect(page.social.posts.length).toBeGreaterThanOrEqual(4);
      for (const post of page.social.posts)
        expect(post.length).toBeGreaterThan(80);
      expect(page.social.cta).toMatch(/[:?]$/);
    }
  });

  it("match the list in the WordPress plugin", () => {
    const php = readFileSync("wpTheme/mu-plugins/edd-social.php", "utf8");
    const list = /LANDING_PAGES = array\(([\s\S]*?)\);/.exec(php)?.[1] ?? "";
    const slugs = [...list.matchAll(/'([a-z0-9-]+)'\s*=>/g)].map((m) => m[1]);
    expect(slugs).toEqual(LANDING_PAGES.map((l) => l.slug));
  });
});
