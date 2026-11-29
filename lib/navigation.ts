// Links shared by the site footers.

import { SITE } from "./site";
import { sectionOf } from "./wordpress/content-types";

interface NavLink {
  href: string;
  label: string;
}

/**
 * Footer links: only the legal pages, which the main menu leaves out. Every
 * other page is in the menu, which is always on screen.
 */
export const FOOTER_LINKS: NavLink[] = [
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
];

/** The site's main pages, in order, for llms.txt. */
export const PAGE_LINKS: NavLink[] = [
  { href: sectionOf("service").path, label: "Services" },
  { href: sectionOf("project").path, label: "Projects" },
  { href: sectionOf("post").path, label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  ...FOOTER_LINKS,
];

/** Paths of pages that WordPress has but the main menu leaves out. */
export const MENU_EXCLUDED_PATHS = ["/terms", "/privacy"];

/** Our social profiles, in the order their icons appear. */
export const SOCIAL_LINKS = [
  { id: "facebook", label: "Facebook", href: SITE.social.facebook },
  { id: "linkedin", label: "LinkedIn", href: SITE.social.linkedin },
] as const;
