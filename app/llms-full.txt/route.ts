// /llms-full.txt — the full text of the about page, every service, project
// and article as one Markdown file, so an AI assistant can read the whole
// site in one request. /llms.txt is the short version.

import { newestFirst } from "@/lib/dates";
import { htmlToMarkdown } from "@/lib/html";
import {
  faqLines,
  introLines,
  itemSection,
  pricingLines,
  textResponse,
} from "@/lib/llms";
import { sortByServiceOrder } from "@/lib/services";
import { SITE, absoluteUrl } from "@/lib/site";
import {
  getPage,
  getPosts,
  getProjects,
  getServices,
  safe,
} from "@/lib/wordpress";

export const revalidate = 3600;

export async function GET() {
  const [about, services, projects, posts] = await Promise.all([
    getPage("about").catch(() => undefined),
    safe(getServices),
    safe(getProjects),
    safe(getPosts),
  ]);

  const lines = [
    `# ${SITE.name}`,
    "",
    ...introLines(),
    "",
    `This is the full text of ${SITE.url}. A shorter summary with links is at ${absoluteUrl("/llms.txt")}.`,
    "",
  ];

  if (about?.content)
    lines.push(
      "## About",
      `Source: ${absoluteUrl("/about")}`,
      "",
      htmlToMarkdown(about.content, 1, SITE.url),
      "",
    );

  lines.push(...pricingLines(), "", ...faqLines(), "", "## Services", "");
  for (const s of sortByServiceOrder(services))
    lines.push(...itemSection("service", s, 3));

  lines.push("## Projects", "");
  for (const p of newestFirst(projects))
    lines.push(...itemSection("project", p, 3));

  lines.push("## Articles", "");
  for (const p of newestFirst(posts)) lines.push(...itemSection("post", p, 3));

  return textResponse(lines);
}
