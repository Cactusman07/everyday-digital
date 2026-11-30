// Shared sections for the Markdown the site serves to AI assistants
// (https://llmstxt.org): /llms.txt, /llms-full.txt and each page's .md version
// (app/md/). Generated from the site data so they never drift from the
// published offer.

import { formatDate } from "./dates";
import { FAQ } from "./faq";
import { htmlToMarkdown } from "./html";
import { PRICE_COPY } from "./pricing";
import { FOUNDER, SITE, absoluteUrl } from "./site";
import { itemPath, type RoutedType } from "./wordpress/content-types";

/**
 * Where a page's Markdown version lives: its path plus ".md". The home
 * page's is /llms.txt.
 */
export const markdownPath = (path: string) =>
  path === "/" ? "/llms.txt" : `${path}.md`;

/** The opening block: summary, location, founder, contact and pricing model. */
export function introLines() {
  return [
    `> ${SITE.description}`,
    "",
    `Location: ${SITE.city}, ${SITE.countryName}. Works with businesses NZ-wide.`,
    `Founder: ${FOUNDER.name}. Contact: ${SITE.email}, ${SITE.phone}, ${absoluteUrl("/contact")}.`,
    `Pricing model: ${PRICE_COPY.overview} We specialise in WordPress and Shopify.`,
  ];
}

/** "## Pricing": every published price, from lib/pricing.ts. */
export function pricingLines() {
  return [
    "## Pricing (NZD, excluding GST)",
    `- ${PRICE_COPY.website}`,
    `- ${PRICE_COPY.quoted}`,
    `- ${PRICE_COPY.hosting}`,
  ];
}

/** "## Frequently asked questions": the home page FAQ as Q/A pairs. */
export function faqLines() {
  return [
    "## Frequently asked questions",
    ...FAQ.flatMap((f) => [`- Q: ${f.q}`, `  A: ${f.a}`]),
  ];
}

/**
 * One post, project or service in full: a heading at `level`, its source
 * URL, the publication line for posts, then its text as Markdown.
 */
export function itemSection(
  type: RoutedType,
  item: {
    title: string;
    slug: string;
    content: string;
    excerpt: string;
    date?: string;
  },
  level: number,
) {
  return [
    `${"#".repeat(level)} ${item.title}`,
    `Source: ${absoluteUrl(itemPath(type, item.slug))}`,
    ...(type === "post" && item.date
      ? [`Published: ${formatDate(item.date)}. Author: ${FOUNDER.name}.`]
      : []),
    "",
    // An <h2> in the item becomes one level below its heading
    htmlToMarkdown(item.content || item.excerpt, level - 1, SITE.url),
    "",
  ];
}

/** A plain-text response, one array entry per line. */
export function textResponse(
  lines: string[],
  headers: Record<string, string> = {},
) {
  return new Response(lines.join("\n") + "\n", {
    headers: { "content-type": "text/plain; charset=utf-8", ...headers },
  });
}
