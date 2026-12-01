// The services, in display order. `slug` matches the WordPress service slug,
// so cards link to /services/<slug> and pick the right icon. `word` is the
// hero word each service is paired with ("Every Day Design") and `colour` is
// that word's accent colour, used for its icon, cards and share image.
// `pricing` is the published price its page shows (none: quoted), `skills`
// the technical skills its page lists where the platform is the point, and
// `examples` the projects its page links to.

import { PRICE_COPY } from "./pricing";

/** Which published price a service shows, on its page and in its Offers. */
type ServicePricing = "website" | "hosting" | "monthly-fee";

interface ServiceInfo {
  slug: string;
  title: string;
  word: string;
  colour: string;
  summary: string;
  tags: readonly string[];
  pricing?: ServicePricing;
  skills?: readonly string[];
  /**
   * Projects the page links to as examples, in order. A project only shows
   * once it's published in WordPress, so a draft can be listed ahead of time.
   */
  examples?: readonly ServiceExample[];
}

/** A project shown as an example on a service's page. */
export interface ServiceExample {
  /** WordPress project slug. */
  slug: string;
  /** Small label above the title; case studies use their sector instead. */
  label?: string;
}

export const SERVICES = [
  {
    slug: "website-design",
    title: "Website Design",
    word: "Design",
    colour: "#4b6ceb",
    pricing: "website",
    summary:
      "Websites designed around your brand and your customers, and built so you can manage them yourself.",
    tags: ["WordPress", "Shopify", "Mobile-first"],
  },
  {
    slug: "development",
    title: "Website Development",
    word: "Digital",
    colour: "#e34beb",
    pricing: "website",
    summary:
      "WordPress and Shopify builds: custom themes, plugins and the integrations that connect them.",
    tags: ["WordPress", "Shopify", "Integrations"],
  },
  {
    slug: "custom-application-development",
    title: "Custom Application Development",
    word: "Engineering",
    colour: "#eb9a4b",
    summary:
      "Web apps, portals and integrations built for how your business actually works, on whatever platform fits. Any platform, every day.",
    tags: ["Web apps", "Cloud", "AI"],
    skills: [
      "Microsoft Azure",
      "AWS",
      "React",
      "Next.js",
      "TypeScript",
      "Node.js",
      "Python",
      "C# and .NET",
      "PHP",
      "AI and LLMs",
      "APIs and integrations",
      "Digital architecture",
    ],
    examples: [
      { slug: "plow-foods-operations-portal" },
      { slug: "pro-golf-management", label: "Game development · Our own" },
      { slug: "we-were-earth", label: "Game development · Our own" },
    ],
  },
  {
    slug: "ecommerce",
    title: "eCommerce",
    word: "Innovation",
    colour: "#9deb4b",
    summary:
      "Online stores set up correctly first time, optimised and monitored regularly, connected to your systems, and automated and integrated where possible.",
    tags: ["Shopify", "WooCommerce", "POS sync"],
  },
  {
    slug: "hosting",
    title: "Web Hosting",
    word: "Reliability",
    colour: "#4bafeb",
    pricing: "hosting",
    summary: `Managed WordPress hosting with backups, firewall, SSL and staging. ${PRICE_COPY.hostingShort}`,
    tags: ["Backups", "Firewall", "Staging"],
  },
  {
    slug: "automation",
    title: "AI & Automation Projects",
    word: "Automation",
    colour: "#834beb",
    summary:
      "We connect your systems, remove the manual steps, and put AI to work where it genuinely helps.",
    tags: ["Integrations", "AI content", "Workflows"],
  },
  {
    slug: "website-reviews",
    title: "Website Reviews",
    word: "Strategy",
    colour: "#eb4b4b",
    summary:
      "A plain-English review of speed, search, security and conversions, with a prioritised list of what to fix.",
    tags: ["SEO", "AI search", "Speed"],
  },
  {
    slug: "digital-consulting",
    title: "Digital Consulting",
    word: "Mentoring",
    colour: "#ebe74b",
    summary:
      "Independent, practical advice from someone who builds and runs online businesses every day.",
    tags: ["Platform advice", "Migrations", "Strategy"],
  },
  {
    slug: "digital-management",
    title: "Digital Management",
    word: "Support",
    colour: "#4bebc8",
    pricing: "monthly-fee",
    summary:
      "Your website or online store looked after for a fixed monthly fee. Content, products, updates, email and domains, all handled.",
    tags: ["Fixed monthly fee", "Websites", "Online stores"],
  },
] as const satisfies readonly ServiceInfo[];

export type ServiceSlug = (typeof SERVICES)[number]["slug"];

export function getServiceMeta(slug: string): ServiceInfo | undefined {
  return SERVICES.find((s) => s.slug === slug);
}

/** Sort key that puts services in {@link SERVICES} order; unknown slugs go last. */
function serviceOrder(slug: string): number {
  const i = SERVICES.findIndex((s) => s.slug === slug);
  return i === -1 ? SERVICES.length : i;
}

/** Sorts any slugged items into service display order (returns a new array). */
export function sortByServiceOrder<T extends { slug: string }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => serviceOrder(a.slug) - serviceOrder(b.slug));
}

/**
 * The services whose words the home hero cycles through ("Every Day <word>"),
 * in the order they were designed for. Their colours, in the same order, are
 * the rotating brand accents (lib/brand.ts). There are seven words but six
 * gradient layers (HERO_GRADIENT_LAYERS): HeroWordCycle shows no gradient on
 * every seventh word, so the pairing of words and colours shifts each lap.
 */
const HERO_SERVICES = (
  [
    "development",
    "automation",
    "website-design",
    "hosting",
    "ecommerce",
    "digital-consulting",
    "website-reviews",
  ] satisfies ServiceSlug[]
).map((slug) => getServiceMeta(slug)!);

export const HERO_WORDS: string[] = HERO_SERVICES.map((s) => s.word);
export const HERO_COLOURS: string[] = HERO_SERVICES.map((s) => s.colour);

/** The default accent: "Every Day Reliability" blue (also --color-accent). */
export const DEFAULT_ACCENT = getServiceMeta("hosting")!.colour;

/** A service's accent colour, or the default for an unknown slug. */
export function serviceColour(slug: string): string {
  return getServiceMeta(slug)?.colour ?? DEFAULT_ACCENT;
}

/** The technical skills a service's page lists, if any. */
export function serviceSkills(slug: string): readonly string[] {
  return getServiceMeta(slug)?.skills ?? [];
}

/** The example projects a service's page links to, if any. */
export function serviceExamples(slug: string): readonly ServiceExample[] {
  return getServiceMeta(slug)?.examples ?? [];
}

/** The published price a service shows, if it has one. */
export function servicePricing(slug: string): ServicePricing | undefined {
  return getServiceMeta(slug)?.pricing;
}

const PRICE_NOTES: Record<ServicePricing, string> = {
  website: PRICE_COPY.overview,
  hosting: PRICE_COPY.hosting,
  "monthly-fee":
    "A fixed monthly fee, with the scope agreed in a free chat first.",
};

/** One line on price for a service page. */
export function servicePriceNote(slug: string): string {
  const pricing = servicePricing(slug);
  return pricing ? PRICE_NOTES[pricing] : PRICE_COPY.quotedService;
}
