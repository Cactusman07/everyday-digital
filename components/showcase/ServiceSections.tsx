// The parts of a service page that posts and projects don't have: the price
// box, the technical skills and the other services. The service route fills
// ItemShowcase's slots with them (app/(site)/services/[slug]/page.tsx).

import Link from "next/link";
import type { CSSProperties } from "react";
import BookingLink from "@/components/shared/BookingLink";
import ServiceIcon from "@/components/shared/ServiceIcon";
import { SERVICES, servicePriceNote, serviceSkills } from "@/lib/services";
import { itemPath } from "@/lib/wordpress/content-types";

/** The price note and a booking button, in place of a featured image. */
export function ServicePrice({ slug }: { slug: string }) {
  return (
    <aside className="show__price">
      <span className="eyebrow">Pricing</span>
      <p>{servicePriceNote(slug)}</p>
      <BookingLink className="btn btn--accent">
        Book a free consultation
      </BookingLink>
    </aside>
  );
}

/** "Technical skills": the platforms and languages a service works in. */
export function ServiceSkills({ slug }: { slug: string }) {
  const skills = serviceSkills(slug);
  if (!skills.length) return null;
  return (
    <section className="show__skills" aria-labelledby="skills-h">
      <h2 id="skills-h" className="show__h2 display-face">
        Technical skills
      </h2>
      <ul>
        {skills.map((s) => (
          <li key={s} className="chip">
            {s}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OtherServices({ current }: { current: string }) {
  return (
    <section className="show__others" aria-labelledby="others-h">
      <h2 id="others-h" className="show__h2 display-face">
        Other services
      </h2>
      <ul>
        {SERVICES.filter((s) => s.slug !== current).map((s) => (
          <li key={s.slug}>
            <Link
              href={itemPath("service", s.slug)}
              className="has-sicon"
              style={{ "--k": s.colour } as CSSProperties}
            >
              <ServiceIcon slug={s.slug} size={36} />
              <span>{s.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
