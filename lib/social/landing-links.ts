// Points social posts at the landing pages (lib/landing.ts). A blog post or
// project about a service gets an extra line under its own link: the landing
// page's call to action and its link, so readers who want that service land
// on the page built to take the enquiry. WordPress can pick the page, or say
// "none"; otherwise it's matched from the item's tags, title and text.
//
// Every link in the captions is tagged for its channel (lib/social/utm.ts).

import { getLandingPage, type LandingPage } from "../landing";
import { absoluteUrl } from "../site";
import { LANDING_LINK_CONTENT, itemLink, withUtm } from "./utm";
import type { Captions, SharePayload } from "./types";

/**
 * Words that put an item on each landing page's subject. Matched against
 * the tags, title, summary and text. Ties go to the earlier page.
 */
const SIGNALS: { slug: string; words: RegExp }[] = [
  {
    slug: "online-store",
    words:
      /\b(e-?commerce|online (?:store|shop)s?|stores?|shops?|woocommerce|shopify|point[- ]of[- ]sale|pos)\b/i,
  },
  {
    slug: "wordpress-website",
    words: /\b(wordpress|web ?design|web ?sites?)\b/i,
  },
  {
    slug: "website-review",
    words:
      /\b(seo|search engines?|ai search|ai overviews?|ai visibility|chatgpt|local search|structured data|schema|web performance|page ?speed|faster|load times?|website (?:reviews?|audits?)|audits?)\b/i,
  },
];

/** Points for each tag that matches, and for a match in each field. */
const WEIGHT = { tag: 2, title: 3, excerpt: 2, text: 1 };

/** Below this, an item isn't clearly about any landing page's subject. */
const THRESHOLD = 3;

/** How strongly an item is about each landing page's subject. */
export function landingScores(p: SharePayload): Record<string, number> {
  return Object.fromEntries(
    SIGNALS.map(({ slug, words }) => {
      const has = (s?: string) => Boolean(s && words.test(s));
      const score =
        (p.tags ?? []).filter(has).length * WEIGHT.tag +
        (has(p.title) ? WEIGHT.title : 0) +
        (has(p.excerpt) ? WEIGHT.excerpt : 0) +
        (has(p.text) ? WEIGHT.text : 0);
      return [slug, score];
    }),
  );
}

/** The landing page an item is most about, if it's clearly about one. */
export function matchLanding(p: SharePayload): LandingPage | undefined {
  const scores = landingScores(p);
  let best: string | undefined;
  for (const { slug } of SIGNALS)
    if (scores[slug] >= THRESHOLD && (!best || scores[slug] > scores[best]))
      best = slug;
  return best ? getLandingPage(best) : undefined;
}

/**
 * The landing page a blog post or project links to: the one WordPress chose,
 * none if it said "none", otherwise the best match. A landing page being
 * shared doesn't link to another one.
 */
export function landingFor(p: SharePayload): LandingPage | undefined {
  if (p.type === "landing" || p.landing === "none") return undefined;
  return (p.landing && getLandingPage(p.landing)) || matchLanding(p);
}

/** Captions for sharing a landing page itself, from its `social.posts`. */
export function landingCaptions(p: SharePayload): Captions {
  const page = getLandingPage(p.landing ?? "");
  const post = page?.social.posts[p.variant ?? 0] ?? p.excerpt ?? p.title;
  return {
    linkedin: `${post}\n\n${p.url}`,
    facebook: `${post}\n\n${p.url}`,
    instagram: `${post}\n\nLink in bio.\n\n#webdesign #nzbusiness #everydaydigital`,
  };
}

/**
 * Finishes the captions: the item's link is tagged for each channel, and
 * Facebook and LinkedIn get the landing page line, if there is one.
 * Instagram captions can't hold links, so they're left as they are.
 */
export function addLinks(
  captions: Captions,
  p: SharePayload,
  landing = landingFor(p),
): Captions {
  const finish = (channel: "facebook" | "linkedin") => {
    let text = captions[channel].split(p.url).join(itemLink(p, channel));
    if (landing) {
      const url = withUtm(
        absoluteUrl(`/lp/${landing.slug}`),
        channel,
        p,
        LANDING_LINK_CONTENT,
      );
      text += `\n\n${landing.social.cta} ${url}`;
    }
    return text;
  };
  return {
    ...captions,
    facebook: finish("facebook"),
    linkedin: finish("linkedin"),
  };
}
