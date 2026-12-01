// The repost rule: a blog post or project that's been posted in the last six
// months isn't posted again, whether it comes from publishing, from "Share
// again now" or from a link already shared by hand. Landing pages, which are
// scheduled every three months, get a two-month gap instead. The Facebook
// Page's own posts are the record, so nothing else has to be stored.

import { env } from "../env";
import { graphGet, graphUrl } from "./channels";
import { type ChannelResult } from "./types";
import { LANDING_LINK_CONTENT } from "./utm";

/** How long before the same link can be posted again. */
export const REPOST_AFTER_MONTHS = 6;

/**
 * Landing pages are scheduled every three months (lib/social/schedule.ts),
 * so their gap is shorter: never twice within two months.
 */
export const LANDING_REPOST_MONTHS = 2;

/** How many pages of the Page's posts to read (100 each). */
const MAX_PAGES = 5;

/** `url` as a URL, with Facebook's outbound wrapper (l.facebook.com/l.php?u=…) removed. */
function unwrap(url: string): URL | undefined {
  try {
    const u = new URL(url);
    const wrapped = u.searchParams.get("u");
    return /(^|\.)facebook\.com$/i.test(u.hostname) && wrapped
      ? unwrap(wrapped)
      : u;
  } catch {
    return undefined;
  }
}

/**
 * A link reduced for comparing: host and path, without the scheme, "www.",
 * query string (UTM tags included), #fragment or trailing slash.
 */
export function linkKey(url: string): string | undefined {
  const u = unwrap(url);
  if (!u) return undefined;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  return `${host}${u.pathname.replace(/\/+$/, "")}`;
}

/**
 * The landing page line under a blog post or project (utm_content
 * "landing-page"): a pointer, not a share of that page, so it doesn't stop
 * the page being posted itself.
 */
const isLandingLine = (url: string) =>
  unwrap(url)?.searchParams.get("utm_content") === LANDING_LINK_CONTENT;

/** `date` moved by a number of calendar months (negative goes back). */
export function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

interface PagePost {
  created_time: string;
  message?: string;
  attachments?: {
    data?: {
      url?: string;
      unshimmed_url?: string;
      target?: { url?: string };
    }[];
  };
}

/** Every link in a Facebook post: in its text and its link preview. */
function postLinks(post: PagePost): string[] {
  const inText = post.message?.match(/https?:\/\/[^\s]+/g) ?? [];
  const attached = (post.attachments?.data ?? []).flatMap((a) => [
    a.unshimmed_url,
    a.url,
    a.target?.url,
  ]);
  return [...inText, ...attached].filter(
    (l): l is string => typeof l === "string" && !isLandingLine(l),
  );
}

/**
 * When `url` was last posted to the Facebook Page within the last `months`
 * (six by default), or undefined if it wasn't (or Facebook isn't set up).
 *
 * @throws If the Page's posts can't be read. Callers treat that as "don't
 *   post", so a failed check never causes a double post.
 */
export async function lastPosted(
  url: string,
  now = new Date(),
  months = REPOST_AFTER_MONTHS,
): Promise<Date | undefined> {
  const page = env("FB_PAGE_ID");
  const token = env("FB_PAGE_TOKEN");
  const key = linkKey(url);
  if (!page || !token || !key) return undefined;

  const since = Math.floor(addMonths(now, -months).getTime() / 1000);
  let next: string | undefined =
    `${graphUrl()}/${page}/posts?fields=created_time,message,attachments` +
    `&since=${since}&limit=100`;

  for (let pages = 0; next && pages < MAX_PAGES; pages++) {
    const res: Response = await graphGet(next, token);
    const j = (await res.json()) as {
      data?: PagePost[];
      paging?: { next?: string };
      error?: { message: string };
    };
    if (!res.ok || !j.data)
      throw new Error(j.error?.message ?? `HTTP ${res.status}`);
    // Newest first, so the first match is the latest
    const match = j.data.find((post) =>
      postLinks(post).some((l) => linkKey(l) === key),
    );
    if (match) return new Date(match.created_time);
    // The token goes with every page, so only follow links to the Graph API
    next = j.paging?.next?.startsWith(`${graphUrl()}/`)
      ? j.paging.next
      : undefined;
  }
  return undefined;
}

const nzDate = (d: Date) =>
  d.toLocaleDateString("en-NZ", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Pacific/Auckland",
  });

/**
 * The repost rule for one item: a result to report instead of posting when
 * the item was posted in the last `months` (or the check failed), or
 * undefined when it's fine to post.
 */
export async function repostBlock(
  url: string,
  now = new Date(),
  months = REPOST_AFTER_MONTHS,
): Promise<ChannelResult | undefined> {
  try {
    const last = await lastPosted(url, now, months);
    return last
      ? {
          ok: false,
          skipped: `already posted ${nzDate(last)}; can be posted again from ${nzDate(addMonths(last, months))}`,
        }
      : undefined;
  } catch (e) {
    return {
      ok: false,
      error: `couldn't check for recent posts, so nothing was posted: ${e instanceof Error ? e.message : "unknown error"}`,
    };
  }
}
