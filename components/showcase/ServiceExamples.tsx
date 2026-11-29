// "Projects like this" on a service's page: the example projects listed for
// the service in lib/services.ts, as work cards linking to each project.
// Projects that aren't published in WordPress yet are skipped.

import Image from "next/image";
import Link from "next/link";
import ShotTransition from "@/components/shared/ShotTransition";
import { caseStudyImage, getCaseStudy } from "@/lib/case-studies";
import { excerptOf } from "@/lib/html";
import { serviceExamples } from "@/lib/services";
import type { WPProject } from "@/lib/wordpress";
import { itemPath } from "@/lib/wordpress/content-types";
import { isCmsMediaUrl } from "@/lib/wordpress/images";

interface Card {
  slug: string;
  label: string;
  title: string;
  summary: string;
  image?: string;
  /** Describes the image: the WordPress alt text, or the name. */
  alt: string;
  own: boolean;
  caseStudy: boolean;
}

/** The cards for a service, in the order lib/services.ts lists them. */
export function exampleCards(
  serviceSlug: string,
  projects: WPProject[],
): Card[] {
  return serviceExamples(serviceSlug).flatMap(({ slug, label }) => {
    const project = projects.find((p) => p.slug === slug);
    if (!project) return [];
    const cs = getCaseStudy(slug);
    const img = project.featuredImage?.node;
    const title = cs?.client ?? project.title.split(":")[0];
    return [
      {
        slug,
        label: cs?.sector ?? label ?? "Project",
        // "We Were Earth: a story-driven…" → "We Were Earth"
        title,
        summary: cs?.summary ?? excerptOf(project, 150),
        image: cs
          ? caseStudyImage(slug)
          : isCmsMediaUrl(img?.sourceUrl)
            ? img.sourceUrl
            : undefined,
        alt: cs ? `${title} website` : img?.altText || `${title} screenshot`,
        own: Boolean(cs?.ownBusiness) || /our own/i.test(label ?? ""),
        caseStudy: Boolean(cs),
      },
    ];
  });
}

export default function ServiceExamples({
  serviceSlug,
  projects,
}: {
  serviceSlug: string;
  projects: WPProject[];
}) {
  const cards = exampleCards(serviceSlug, projects);
  if (!cards.length) return null;
  return (
    <section className="show__examples" aria-labelledby="examples-h">
      <h2 id="examples-h" className="show__h2">
        Projects like this
      </h2>
      <ul className={`work-grid${cards.length > 2 ? " work-grid--3" : ""}`}>
        {cards.map((c) => {
          const media = (
            <div className="work-card__media">
              {c.image && (
                <Image
                  src={c.image}
                  alt={c.alt}
                  fill
                  sizes="(max-width: 760px) 100vw, 33vw"
                  className="work-card__img"
                />
              )}
            </div>
          );
          return (
            <li
              key={c.slug}
              className={`work-card${c.own ? " work-card--own" : ""}`}
            >
              <Link
                href={itemPath("project", c.slug)}
                className="work-card__link"
              >
                {/* Case study screenshots grow into the case study's header */}
                {c.caseStudy ? (
                  <ShotTransition slug={c.slug}>{media}</ShotTransition>
                ) : (
                  media
                )}
                <div className="work-card__body">
                  <span className="work-card__sector">{c.label}</span>
                  <h3>{c.title}</h3>
                  <p>{c.summary}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
