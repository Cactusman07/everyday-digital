// POST /api/social — called by the WordPress "EDD Social Share" plugin the
// first time a blog post or project is published (wpTheme/mu-plugins/edd-social.php).
// A landing page can be shared the same way: { "type": "landing", "landing": "<slug>" }.
//
// 1. Checks the shared secret (SOCIAL_WEBHOOK_SECRET).
// 2. Validates the payload (lib/social/types.ts).
// 3. Shares it: captions, tagged links, the repost rule, then the channels
//    (lib/social/share.ts).
// 4. Returns what happened; WordPress stores it on the item.
//
// Test mode is on until SOCIAL_LIVE=1: nothing is posted. See
// docs/SOCIAL-AUTOMATION.md.

import { NextResponse, type NextRequest } from "next/server";
import { hasBearerSecret } from "@/lib/auth";
import { env } from "@/lib/env";
import { share } from "@/lib/social/share";
import { parseSharePayload, type SharePayload } from "@/lib/social/types";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const secret = env("SOCIAL_WEBHOOK_SECRET");
  if (!secret)
    return NextResponse.json(
      { ok: false, error: "SOCIAL_WEBHOOK_SECRET is not configured" },
      { status: 500 },
    );
  if (!hasBearerSecret(req, secret))
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 },
    );

  let payload: SharePayload;
  try {
    payload = parseSharePayload(await req.json());
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "bad request" },
      { status: 400 },
    );
  }

  return NextResponse.json(await share(payload));
}
