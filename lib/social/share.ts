// Sharing one item to the social channels: the steps behind POST /api/social
// (blog posts and projects from WordPress) and the daily schedule (landing
// pages, app/api/social/scheduled).
//
// 1. Writes three captions (lib/social/captions.ts).
// 2. Tags every link for its channel, and adds the matching landing page's
//    line under a blog post or project (lib/social/landing-links.ts).
// 3. Checks the repost rule: an item posted to the Facebook Page in the last
//    six months (two for a landing page) isn't posted again
//    (lib/social/repost.ts).
// 4. Posts to Facebook, Instagram and LinkedIn (lib/social/channels.ts).
//
// Test mode is on until SOCIAL_LIVE=1: captions are written and returned, and
// each channel reports whether it's ready (Facebook's token is checked with a
// read-only request), but nothing is posted.

import { env } from "../env";
import { writeCaptions } from "./captions";
import {
  checkFacebook,
  checkSetUp,
  postFacebook,
  postInstagram,
  postLinkedIn,
} from "./channels";
import { addLinks, landingFor } from "./landing-links";
import {
  LANDING_REPOST_MONTHS,
  REPOST_AFTER_MONTHS,
  repostBlock,
} from "./repost";
import type { Captions, ChannelResult, SharePayload } from "./types";

export interface ShareResult {
  ok: true;
  dryRun: boolean;
  aiCaptions: boolean;
  captions: Captions;
  /** The landing page the captions link to, if any. */
  landing: string | null;
  results: Record<string, ChannelResult>;
  at: string;
}

/** Runs one channel, turning a thrown error into a failed result. */
async function attempt(
  fn: () => Promise<ChannelResult>,
): Promise<ChannelResult> {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "failed" };
  }
}

/** Shares one item, or reports why it wasn't shared. */
export async function share(payload: SharePayload): Promise<ShareResult> {
  const landing = landingFor(payload);
  const written = await writeCaptions(payload);
  const captions = addLinks(written.captions, payload, landing);
  const dryRun = env("SOCIAL_LIVE") !== "1";

  // Posted recently (or the check failed): post nothing
  const blocked = await repostBlock(
    payload.url,
    new Date(),
    payload.type === "landing" ? LANDING_REPOST_MONTHS : REPOST_AFTER_MONTHS,
  );

  let results: Record<string, ChannelResult>;
  if (blocked) {
    results = { facebook: blocked, instagram: blocked, linkedin: blocked };
  } else if (dryRun) {
    // Nothing is posted; report which channels are ready, checking the
    // Facebook token with a read-only request
    results = { facebook: await attempt(checkFacebook), ...checkSetUp() };
  } else {
    const [facebook, instagram, linkedin] = await Promise.all([
      attempt(() => postFacebook(payload, captions.facebook)),
      attempt(() => postInstagram(payload, captions.instagram)),
      attempt(() => postLinkedIn(payload, captions.linkedin)),
    ]);
    results = { facebook, instagram, linkedin };
  }

  return {
    ok: true,
    dryRun,
    aiCaptions: written.ai,
    captions,
    landing: landing?.slug ?? null,
    results,
    at: new Date().toISOString(),
  };
}
