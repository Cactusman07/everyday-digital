// "Projects completed / 99+ / And counting", counting up as it scrolls into
// view. On the home page beside the price, and on the landing pages.

import { PROJECTS_COMPLETED } from "@/lib/site";
import StatCount from "./StatCount";

export default function ProjectsCount({
  numClassName,
}: {
  /** Sizes the number for its page. */
  numClassName: string;
}) {
  return (
    <StatCount
      label="Projects completed"
      to={PROJECTS_COMPLETED}
      suffix="+"
      sub="And counting"
      spoken={`${PROJECTS_COMPLETED}+, and counting`}
      numClassName={numClassName}
    />
  );
}
