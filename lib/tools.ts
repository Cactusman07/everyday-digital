// The tools we build with, for the sliding band above the price on the home
// page. Only brands whose rules let us show their logo get one, and it's
// shown unaltered on a white tile:
// - WordPress: allowed on a page describing our services
//   (wordpressfoundation.org/trademark-policy).
// - Shopify: Shopify Partners may show it (help.shopify.com, "Shopify
//   branding for Partners").
// - Cloudways: the badge Cloudways gives its agency partners.
// Apple, Google, Microsoft (Azure), WooCommerce and Anthropic (Claude) don't
// allow their logos without written permission, so they're named in text,
// which their guidelines allow for saying what we work with.

export interface ToolLogo {
  name: string;
  src: string;
  width: number;
  height: number;
  /** Sets the logo's size on its tile: square marks, wide wordmarks, badges. */
  shape: "mark" | "wordmark" | "badge";
}

export const TOOL_LOGOS: ToolLogo[] = [
  {
    name: "WordPress",
    src: "/images/tools/wordpress.png",
    width: 240,
    height: 240,
    shape: "mark",
  },
  {
    name: "Shopify",
    src: "/images/tools/shopify.svg",
    width: 304,
    height: 87,
    shape: "wordmark",
  },
  {
    name: "Cloudways Agency Partner, Bronze",
    src: "/images/tools/cloudways-agency-partner-bronze.svg",
    width: 93,
    height: 93,
    shape: "badge",
  },
];

/** Tools named in text, in the order they slide past. */
export const TOOL_NAMES = [
  "WooCommerce",
  "Next.js",
  "Azure",
  "Claude",
  "Xero",
  "MYOB",
  "Lightspeed",
  "React",
  "Elementor",
  "Apple",
  "Google",
];

/** Shown as "99+" next to the price on the home page. */
export const PROJECTS_COMPLETED = 99;
