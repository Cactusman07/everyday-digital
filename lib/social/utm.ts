// UTM tags for every link the social poster shares, so Google Analytics can
// say which channel and which post a visit came from:
//
//   utm_source   facebook, linkedin or instagram
//   utm_medium   social
//   utm_campaign what was shared: blog-<slug>, project-<slug> or lp-<slug>
//   utm_content  landing-page on the extra landing page link under a blog
//                post or project (lib/social/landing-links.ts); wording-<n>
//                when a landing page is shared, for which of its captions
//                was used; left off a blog post's or project's own link
//
// The repost rule compares links without their query string, so tagged and
// untagged links to the same page still count as the same page.

import type { Channel, SharePayload } from "./types";

export const UTM_MEDIUM = "social";

/** utm_content of the landing page link added under a post or project. */
export const LANDING_LINK_CONTENT = "landing-page";

const CAMPAIGN_PREFIX: Record<SharePayload["type"], string> = {
  post: "blog",
  project: "project",
  landing: "lp",
};

/** utm_campaign for an item: its type and slug, e.g. "blog-my-article". */
export function utmCampaign(p: SharePayload): string {
  const slug = new URL(p.url).pathname.split("/").filter(Boolean).pop();
  return `${CAMPAIGN_PREFIX[p.type]}-${slug ?? "home"}`;
}

/** `url` with UTM tags for a link shared on `channel` as part of `p`. */
export function withUtm(
  url: string,
  channel: Channel,
  p: SharePayload,
  content?: string,
): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", channel);
  u.searchParams.set("utm_medium", UTM_MEDIUM);
  u.searchParams.set("utm_campaign", utmCampaign(p));
  if (content) u.searchParams.set("utm_content", content);
  return u.toString();
}

/**
 * The item's own link, tagged for `channel`. A landing page's link also says
 * which of its captions was used, so the wordings can be compared.
 */
export const itemLink = (p: SharePayload, channel: Channel) =>
  withUtm(
    p.url,
    channel,
    p,
    p.type === "landing" ? `wording-${(p.variant ?? 0) + 1}` : undefined,
  );
