// "In good company": the client logo wall on the home page, after the work
// track. Each tile links to the client's project page. Logos and links come
// from lib/clients.ts.

import Image from "next/image";
import Link from "next/link";
import {
  CLIENT_LOGOS,
  balancedLogoWidth,
  clientHref,
  clientLogoSrc,
} from "@/lib/clients";

export default function LogoWall() {
  return (
    <section className="logo-wall" aria-labelledby="clients-h">
      <div className="logo-wall__head" data-reveal>
        <p className="eyebrow">Who we work with</p>
        <h2 id="clients-h" className="display dive-h dive-h--sm">
          In good company.
        </h2>
        <p className="logo-wall__sub">
          Bike shops, sausage makers, photographers and our own stores. Pick a
          logo to see what we built.
        </p>
      </div>
      <ul className="logo-wall__list">
        {CLIENT_LOGOS.map((c) => (
          <li key={c.slug}>
            <Link href={clientHref(c.slug)} className="logo-tile">
              <span className="logo-tile__mark">
                <Image
                  src={clientLogoSrc(c.slug)}
                  alt={`${c.name} logo`}
                  width={c.width}
                  height={c.height}
                  style={{ width: balancedLogoWidth(c) }}
                  sizes="240px"
                />
              </span>
              {/* The logo's alt text already gives the name to screen readers */}
              <span className="logo-tile__name" aria-hidden="true">
                {c.name}
              </span>
              <span className="logo-tile__kind">
                {c.kind}
                <span aria-hidden="true" className="logo-tile__go">
                  {" "}
                  →
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
