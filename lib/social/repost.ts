// The repost rule: a blog post or project that's been posted in the last six
// months isn't posted again, whether it comes from publishing, from "Share
// again now" or from a link already shared by hand. The Facebook Page's own
// posts are the record, so nothing else has to be stored.

import { env } from "../env";
import { REQUEST_TIMEOUT_MS, graphUrl } from "./channels";
import { type ChannelResult } from "./types";

/** How long before the same link can be posted again. */
export const REPOST_AFTER_MONTHS = 6;

/** How many pages of the Page's posts to read (100 each). */
const MAX_PAGES = 5;

/**
 * A link reduced for comparing: host and path, without the scheme, "www.",
 * query string, #fragment or trailing slash. Facebook's outbound wrapper
 * (l.facebook.com/l.php?u=…) is unwrapped first.
 */
export function linkKey(url: string): string | undefined {
  try {
    const u = new URL(url);
    const wrapped = u.searchParams.get("u");
    if (/(^|\.)facebook\.com$/i.test(u.hostname) && wrapped)
      return linkKey(wrapped);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    return `${host}${u.pathname.replace(/\/+$/, "")}`;
  } catch {
    return undefined;
  }
}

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
  return [...inText, ...attached].filter((l): l is string => Boolean(l));
}

/**
 * When `url` was last posted to the Facebook Page within the last six
 * months, or undefined if it wasn't (or Facebook isn't set up).
 *
 * @throws If the Page's posts can't be read. Callers treat that as "don't
 *   post", so a failed check never causes a double post.
 */
export async function lastPosted(
  url: string,
  now = new Date(),
): Promise<Date | undefined> {
  const page = env("FB_PAGE_ID");
  const token = env("FB_PAGE_TOKEN");
  const key = linkKey(url);
  if (!page || !token || !key) return undefined;

  const since = Math.floor(
    addMonths(now, -REPOST_AFTER_MONTHS).getTime() / 1000,
  );
  let next: string | undefined =
    `${graphUrl()}/${page}/posts?fields=created_time,message,attachments` +
    `&since=${since}&limit=100&access_token=${encodeURIComponent(token)}`;

  for (let pages = 0; next && pages < MAX_PAGES; pages++) {
    const res: Response = await fetch(next, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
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
    // The next page's URL carries the token, so only follow it to the Graph API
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
 * the item was posted in the last six months (or the check failed), or
 * undefined when it's fine to post.
 */
export async function repostBlock(
  url: string,
  now = new Date(),
): Promise<ChannelResult | undefined> {
  try {
    const last = await lastPosted(url, now);
    return last
      ? {
          ok: false,
          skipped: `already posted ${nzDate(last)}; can be posted again from ${nzDate(addMonths(last, REPOST_AFTER_MONTHS))}`,
        }
      : undefined;
  } catch (e) {
    return {
      ok: false,
      error: `couldn't check for recent posts, so nothing was posted: ${e instanceof Error ? e.message : "unknown error"}`,
    };
  }
}
