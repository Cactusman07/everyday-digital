// The client logo wall on the home page (components/home/LogoWall.tsx). Each
// logo links to the client's project page. The logos are white on
// transparent PNGs in public/images/clients/, named after the project slug,
// so they sit on the black page in one colour whatever the original brand.

import { itemPath } from "./wordpress/content-types";

export interface ClientLogo {
  /** WordPress project slug: the logo's file name and its link. */
  slug: string;
  name: string;
  /** What they do, under the name. */
  kind: string;
  /** The PNG's pixel size, for next/image and the logo's balanced width. */
  width: number;
  height: number;
}

export const CLIENT_LOGOS: ClientLogo[] = [
  {
    slug: "ride-rotorua-store-website",
    name: "Ride Rotorua Store",
    kind: "Bike shop",
    width: 515,
    height: 34,
  },
  {
    slug: "home-office-space",
    name: "Home Office Space",
    kind: "Furniture store",
    width: 278,
    height: 283,
  },
  {
    slug: "plow-foods-operations-portal",
    name: "Plow Foods",
    kind: "Snack maker",
    width: 406,
    height: 283,
  },
  {
    slug: "nz-in-pictures",
    name: "NZ In Pictures",
    kind: "Photography",
    width: 188,
    height: 210,
  },
  {
    slug: "fritzs-wieners",
    name: "Fritz's Wieners",
    kind: "Sausage maker",
    width: 388,
    height: 339,
  },
];

export const clientLogoSrc = (slug: string) => `/images/clients/${slug}.png`;
export const clientHref = (slug: string) => itemPath("project", slug);

/**
 * Display width, in px, that gives every logo about the same visual weight.
 * Sizing by area rather than height stops a long wordmark from dwarfing a
 * square mark: a square logo is `size` wide, a 4:1 wordmark twice that.
 */
export function balancedLogoWidth(
  { width, height }: Pick<ClientLogo, "width" | "height">,
  size = 76,
): number {
  return Math.round(size * Math.sqrt(width / height));
}
