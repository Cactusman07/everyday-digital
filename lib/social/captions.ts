// Captions for the three channels. By default they're simple templates: the
// headline, the item's summary and the link. Setting ANTHROPIC_API_KEY has
// Claude write them from the item's own text instead; if that call fails or
// is declined, the templates are used, so posting never depends on it.
// Landing pages always use their own hand-written caption (lib/landing.ts).
// The links are tagged and the landing page line added afterwards
// (lib/social/landing-links.ts).

import Anthropic from "@anthropic-ai/sdk";
import { excerptText, stripHtml } from "../html";
import { FOUNDER, SITE } from "../site";
import { env } from "../env";
import { landingCaptions } from "./landing-links";
import {
  CHANNELS,
  SHARE_WORDING,
  type Captions,
  type SharePayload,
} from "./types";

const DEFAULT_MODEL = "claude-sonnet-5-5";

const STYLE = `You write social media posts for ${SITE.name}, a small ${SITE.city} web design, development, hosting and automation business run by ${FOUNDER.name}.
Voice: friendly, plain New Zealand English (NZ spelling), confident but never salesy. Short sentences. No buzzwords, no hype words like "revolutionise", "game-changer", "unlock", "elevate", "seamless". At most one emoji per post, often none.
Only use facts that appear in the source text. Never invent numbers, results, quotes or client names.`;

/** JSON schema for Claude's reply, enforced by structured outputs. */
const CAPTIONS_SCHEMA = {
  type: "object",
  properties: Object.fromEntries(CHANNELS.map((c) => [c, { type: "string" }])),
  required: [...CHANNELS],
  additionalProperties: false,
} as const;

/** Longest summary in a template caption, in characters. */
const LEAD_LENGTH = 280;

/**
 * The summary line of a template caption: the excerpt without WordPress's
 * trailing "[…]", or failing that the start of the text. Long summaries end
 * at a full stop where there's one past halfway, otherwise at a word.
 */
export function captionLead(p: SharePayload, max = LEAD_LENGTH): string {
  const excerpt = stripHtml(p.excerpt).replace(/\s*\[(…|\.\.\.)\]$/, "");
  const text = excerpt || stripHtml(p.text);
  if (text === p.title) return "";
  if (text.length <= max) return text;
  const sentence = /^[\s\S]*[.!?](?=\s|$)/.exec(text.slice(0, max))?.[0];
  return sentence && sentence.length > max / 2
    ? sentence
    : excerptText(text, max);
}

/**
 * Template captions: the headline, the summary and the link. These are the
 * captions while ANTHROPIC_API_KEY isn't set, and the fallback when Claude's
 * reply is unusable.
 */
export function fallbackCaptions(p: SharePayload): Captions {
  if (p.type === "landing") return landingCaptions(p);
  const { headline } = SHARE_WORDING[p.type];
  const lead = captionLead(p);
  const opening = [`${headline}: ${p.title}`, lead]
    .filter(Boolean)
    .join("\n\n");
  return {
    linkedin: `${opening}\n\nRead it here: ${p.url}`,
    facebook: `${opening}\n\n${p.url}`,
    instagram: `${opening}\n\nLink in bio.\n\n#webdesign #nzbusiness #everydaydigital`,
  };
}

function prompt(p: SharePayload, subject: string) {
  return `Write three posts announcing ${subject}.

Title: ${p.title}
Summary: ${p.excerpt ?? ""}
Tags: ${(p.tags ?? []).join(", ")}
Link: ${p.url}
Source text (for facts only):
"""
${(p.text ?? "").slice(0, 3500)}
"""

Rules per channel:
- linkedin: 600–1200 characters. Open with a specific, useful line (not "Excited to share"). 2–4 short paragraphs that give the reader one real takeaway, then the link on its own line. 2–3 hashtags at the end.
- facebook: 250–500 characters, conversational, end with the link.
- instagram: 300–600 characters, no link (say "Link in bio"), 5–8 relevant hashtags on the last line including #everydaydigital and #nzbusiness.`;
}

/**
 * Checks Claude's structured reply has all three captions.
 *
 * @throws If the reply isn't JSON or a caption is missing or empty.
 */
export function parseCaptions(reply: string): Captions {
  const c = JSON.parse(reply) as Partial<Captions>;
  for (const k of CHANNELS)
    if (typeof c[k] !== "string" || !c[k])
      throw new Error(`missing ${k} caption`);
  return c as Captions;
}

/** Captions for an item, and whether Claude wrote them. */
export async function writeCaptions(
  p: SharePayload,
): Promise<{ captions: Captions; ai: boolean }> {
  const apiKey = env("ANTHROPIC_API_KEY");
  if (!apiKey || p.type === "landing")
    return { captions: fallbackCaptions(p), ai: false };

  try {
    const client = new Anthropic({ apiKey, timeout: 30_000 });
    const response = await client.beta.messages.create({
      model: env("SOCIAL_MODEL") ?? DEFAULT_MODEL,
      max_tokens: 16000,
      // Short, well-specified writing: low effort keeps it quick and cheap
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: CAPTIONS_SCHEMA },
      },
      // If the model declines, the API retries on a fallback model in the same call
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: STYLE,
      messages: [
        { role: "user", content: prompt(p, SHARE_WORDING[p.type].subject) },
      ],
    });
    if (response.stop_reason === "refusal") {
      const details = response.stop_details;
      const category = details?.type === "refusal" ? details.category : null;
      throw new Error(`declined (${category ?? "unknown"})`);
    }
    const text = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("");
    return { captions: parseCaptions(text), ai: true };
  } catch (e) {
    console.error("[social] caption fallback:", e);
    return { captions: fallbackCaptions(p), ai: false };
  }
}
