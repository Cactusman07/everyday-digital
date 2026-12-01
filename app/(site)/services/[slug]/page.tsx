import { ServiceJsonLd } from "@/components/seo/JsonLd";
import ServiceIcon from "@/components/shared/ServiceIcon";
import ItemShowcase from "@/components/showcase/ItemShowcase";
import ServiceExamples from "@/components/showcase/ServiceExamples";
import {
  OtherServices,
  ServicePrice,
  ServiceSkills,
} from "@/components/showcase/ServiceSections";
import { serviceRoute, type SlugParams } from "@/lib/detail-routes";
import { getServiceMeta, serviceColour } from "@/lib/services";
import { getProjects, safe } from "@/lib/wordpress";

export const generateStaticParams = serviceRoute.generateStaticParams;
export const generateMetadata = serviceRoute.generateMetadata;

export default async function ServicePage(props: SlugParams) {
  const {
    item: service,
    items,
    testimonials,
    meta,
    url,
  } = await serviceRoute.load(props);
  const { slug } = service;
  const info = getServiceMeta(slug);
  // For the "Projects like this" examples (lib/services.ts)
  const projects = await safe(getProjects);
  return (
    <>
      <ServiceJsonLd
        slug={slug}
        name={service.title}
        description={meta.description}
        url={url}
        image={meta.image}
      />
      <ItemShowcase
        showcase={{ type: "service", item: service, siblings: items }}
        testimonials={testimonials}
        accent={serviceColour(slug)}
        icon={
          info && <ServiceIcon slug={slug} size={72} className="show__icon" />
        }
        eyebrow={info && `Every Day ${info.word}`}
        aside={<ServicePrice slug={slug} />}
        afterArticle={
          <>
            <ServiceSkills slug={slug} />
            <ServiceExamples serviceSlug={slug} projects={projects} />
          </>
        }
        afterNav={<OtherServices current={slug} />}
      />
    </>
  );
}
