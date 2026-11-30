// A testimonial quoted in full, with its attribution, for case studies.
// (Landing pages use the testimonial card instead, like the rest of the site.)

import type { Testimonial } from "@/lib/testimonials";

export default function PullQuote({
  testimonial,
  className = "",
}: {
  testimonial: Testimonial;
  className?: string;
}) {
  const { lead, rest, name, company } = testimonial;
  return (
    <figure className={`quote-lead ${className}`.trim()}>
      <blockquote>
        <p>“{rest ? `${lead} ${rest}` : lead}”</p>
      </blockquote>
      <figcaption>
        — {name}
        {company && `, ${company}`}
      </figcaption>
    </figure>
  );
}
