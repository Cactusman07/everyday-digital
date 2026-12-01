// "Projects like this" on a service's page: the example projects listed for
// the service in lib/services.ts, as work cards linking to each project.
// Projects that aren't published in WordPress yet are skipped.

import WorkCards, {
  caseStudyCard,
  type WorkCard,
} from "@/components/shared/WorkCards";
import { getCaseStudy } from "@/lib/case-studies";
import { excerptOf } from "@/lib/html";
import { serviceExamples } from "@/lib/services";
import type { WPProject } from "@/lib/wordpress";
import { isCmsMediaUrl } from "@/lib/wordpress/images";

/** The cards for a service, in the order lib/services.ts lists them. */
export function exampleCards(
  serviceSlug: string,
  projects: WPProject[],
): WorkCard[] {
  return serviceExamples(serviceSlug).flatMap(({ slug, label }) => {
    const project = projects.find((p) => p.slug === slug);
    if (!project) return [];
    const ownByLabel = /our own/i.test(label ?? "");
    const cs = getCaseStudy(slug);
    if (cs) {
      const card = caseStudyCard(cs);
      return [{ ...card, own: card.own || ownByLabel }];
    }
    const img = project.featuredImage?.node;
    // "We Were Earth: a story-driven…" → "We Were Earth"
    const title = project.title.split(":")[0];
    return [
      {
        slug,
        label: label ?? "Project",
        title,
        summary: excerptOf(project, 150),
        image: isCmsMediaUrl(img?.sourceUrl) ? img.sourceUrl : undefined,
        alt: img?.altText || `${title} screenshot`,
        own: ownByLabel,
        caseStudy: false,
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
      <h2 id="examples-h" className="show__h2 display-face">
        Projects like this
      </h2>
      <WorkCards cards={cards} columns={cards.length > 2 ? 3 : 2} />
    </section>
  );
}
