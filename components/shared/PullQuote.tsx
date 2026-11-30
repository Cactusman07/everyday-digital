// A testimonial as a pull quote. By default only its opening line, large;
// `full` shows the whole quote in readable type, for case studies. (Landing
// pages use the testimonial card instead, like the rest of the site.)

import type { Testimonial } from "@/lib/testimonials";

export default function PullQuote({
  testimonial,
  full = false,
  className = "",
}: {
  testimonial: Testimonial;
  full?: boolean;
  className?: string;
}) {
  const { lead, rest, name, company } = testimonial;
  const text = full && rest ? `${lead} ${rest}` : lead;
  return (
    <figure
      className={`quote-lead ${full ? "quote-lead--full" : ""} ${className}`.trim()}
    >
      <blockquote>
        <p>“{text}”</p>
      </blockquote>
      <figcaption>
        — {name}
        {company && `, ${company}`}
      </figcaption>
    </figure>
  );
}
