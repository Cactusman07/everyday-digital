// Project cards: screenshot, label, title and summary, linking to the
// project. Used for case studies on landing pages ("Recent work"), the About
// page and under a case study ("Other projects"), and for "Projects like this"
// on service pages.

import Image from "next/image";
import Link from "next/link";
import { caseStudyImage, type CaseStudyMeta } from "@/lib/case-studies";
import { itemPath } from "@/lib/wordpress/content-types";
import Reveal from "./Reveal";
import ShotTransition from "./ShotTransition";

export interface WorkCard {
  /** WordPress project slug. */
  slug: string;
  /** The small line above the title, e.g. the sector. */
  label: string;
  title: string;
  summary: string;
  image?: string;
  /** Describes the image. */
  alt: string;
  /** One of our own businesses, which gets its own styling. */
  own: boolean;
  /** A case study: its screenshot grows into the case study's header. */
  caseStudy: boolean;
}

/** A case study as a card. */
export const caseStudyCard = (c: CaseStudyMeta): WorkCard => ({
  slug: c.slug,
  label: c.sector,
  title: c.client,
  summary: c.summary,
  image: caseStudyImage(c.slug),
  alt: `${c.client} website`,
  own: Boolean(c.ownBusiness),
  caseStudy: true,
});

export default function WorkCards({
  cards,
  columns = 2,
}: {
  cards: WorkCard[];
  columns?: 2 | 3;
}) {
  return (
    <Reveal
      className={`work-grid${columns === 3 ? " work-grid--3" : ""}`}
      as="ul"
    >
      {cards.map((c) => (
        <li
          key={c.slug}
          className={`work-card${c.own ? " work-card--own" : ""}`}
        >
          <Link href={itemPath("project", c.slug)} className="work-card__link">
            <ShotTransition slug={c.caseStudy ? c.slug : undefined}>
              <div className="work-card__media">
                {c.image && (
                  <Image
                    src={c.image}
                    alt={c.alt}
                    fill
                    sizes={`(max-width: 760px) 100vw, ${columns === 3 ? "33vw" : "50vw"}`}
                    className="work-card__img"
                  />
                )}
              </div>
            </ShotTransition>
            <div className="work-card__body">
              <span className="work-card__sector">{c.label}</span>
              <h3>{c.title}</h3>
              <p>{c.summary}</p>
            </div>
          </Link>
        </li>
      ))}
    </Reveal>
  );
}
