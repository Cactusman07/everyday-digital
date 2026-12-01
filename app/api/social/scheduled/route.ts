// GET /api/social/scheduled — run once a day by Vercel Cron (vercel.json).
// Shares the landing pages that are due in lib/social/schedule.ts (each with
// the caption for its round), one after another, through the same steps as
// POST /api/social (lib/social/share.ts).
//
// Vercel sends `Authorization: Bearer <CRON_SECRET>` when the CRON_SECRET
// environment variable is set; without it, the route refuses to run.

import { NextResponse, type NextRequest } from "next/server";
import { hasBearerSecret } from "@/lib/auth";
import { env } from "@/lib/env";
import { dueShares } from "@/lib/social/schedule";
import { share, type ShareResult } from "@/lib/social/share";
import { landingPayload } from "@/lib/social/types";

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const secret = env("CRON_SECRET");
  if (!secret)
    return NextResponse.json(
      { ok: false, error: "CRON_SECRET is not configured" },
      { status: 500 },
    );
  if (!hasBearerSecret(req, secret))
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 },
    );

  const shared: (ShareResult | { ok: false; error: string })[] = [];
  for (const due of dueShares()) {
    try {
      shared.push(await share(landingPayload(due.landing, due.round)));
    } catch (e) {
      shared.push({
        ok: false,
        error: `${due.landing}: ${e instanceof Error ? e.message : "failed"}`,
      });
    }
  }
  return NextResponse.json({ ok: true, shared });
}
