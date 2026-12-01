// Shapes shared by the /api/social route and its helpers.

import { getLandingPage } from "../landing";
import { absoluteUrl } from "../site";
import { toContentType } from "../wordpress/content-types";

/** The WordPress content types that get announced on social media. */
export type ItemType = "post" | "project";

/**
 * What's shared: a blog post or project (sent by the WordPress "EDD Social
 * Share" plugin), or a landing page (from the schedule, lib/social/schedule.ts).
 */
export interface SharePayload {
  type: ItemType | "landing";
  title: string;
  excerpt?: string;
  /** The item's plain text, used for facts only. */
  text?: string;
  /** The published URL of the item. */
  url: string;
  /** Featured image URL. Instagram needs a JPEG. */
  image?: string;
  tags?: string[];
  /**
   * Landing pages (lib/landing.ts). For a blog post or project: which page
   * its captions link to, as a slug, "none", or "auto" (or left out) to match
   * one from the subject (lib/social/landing-links.ts). For a landing page:
   * its own slug.
   */
  landing?: string;
}

/** The channels a post goes to, in the order captions are written. */
export const CHANNELS = ["linkedin", "facebook", "instagram"] as const;
export type Channel = (typeof CHANNELS)[number];

/** One caption per channel. */
export type Captions = Record<Channel, string>;

export type ChannelResult =
  { ok: true; id?: string } | { ok: false; error?: string; skipped?: string };

/**
 * Validates a request body as a {@link SharePayload}.
 *
 * @throws With a message suitable for a 400 response.
 */
export function parseSharePayload(body: unknown): SharePayload {
  if (!body || typeof body !== "object")
    throw new Error("expected a JSON object");
  const b = body as Record<string, unknown>;
  if (b.type === "landing") {
    const page = getLandingPage(typeof b.landing === "string" ? b.landing : "");
    if (!page) throw new Error("landing must be a landing page slug");
    return landingPayload(page.slug);
  }
  const type = toContentType(typeof b.type === "string" ? b.type : undefined);
  if (type !== "post" && type !== "project")
    throw new Error('type must be "post", "project" or "landing"');
  if (typeof b.title !== "string" || !b.title.trim())
    throw new Error("title is required");
  if (typeof b.url !== "string" || !/^https?:\/\//.test(b.url))
    throw new Error("url must be an absolute URL");
  /** A string field, cut to `max` characters (they all end up in a prompt). */
  const str = (v: unknown, max: number) =>
    typeof v === "string" ? v.slice(0, max) : undefined;
  return {
    type,
    title: b.title.trim().slice(0, 300),
    excerpt: str(b.excerpt, 1000),
    text: str(b.text, 4000),
    // Always a link to this site, whatever host WordPress sent
    url: absoluteUrl(new URL(b.url).pathname),
    image: str(b.image, 2000),
    tags: Array.isArray(b.tags)
      ? b.tags
          .filter((t): t is string => typeof t === "string")
          .slice(0, 20)
          .map((t) => t.slice(0, 50))
      : undefined,
    landing: str(b.landing, 50),
  };
}

/**
 * The payload for sharing a landing page itself.
 *
 * @throws If there's no landing page with that slug.
 */
export function landingPayload(slug: string): SharePayload {
  const page = getLandingPage(slug);
  if (!page) throw new Error(`no landing page "${slug}"`);
  return {
    type: "landing",
    title: page.title,
    excerpt: page.description,
    url: absoluteUrl(`/lp/${page.slug}`),
    landing: page.slug,
  };
}

/** How blog posts and projects are described in captions. */
export const SHARE_WORDING: Record<
  ItemType,
  { headline: string; subject: string }
> = {
  post: { headline: "New on the blog", subject: "a new blog article" },
  project: {
    headline: "New project",
    subject: "a project we've just delivered for a client",
  },
};
