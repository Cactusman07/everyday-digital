// Each page as Markdown, for AI assistants and agents (https://llmstxt.org).
// next.config.ts rewrites `<page>.md`, and a page's own URL requested with
// `Accept: text/markdown`, to here. The home page's Markdown is /llms.txt.
// The canonical Link header points search engines at the HTML page.

import { newestFirst } from "@/lib/dates";
import { excerptOf, htmlToMarkdown } from "@/lib/html";
import { itemSection, markdownPath, textResponse } from "@/lib/llms";
import { sortByServiceOrder } from "@/lib/services";
import { SITE, absoluteUrl } from "@/lib/site";
import {
  getPage,
  getPages,
  getPosts,
  getProjects,
  getServices,
  pageSlug,
  safe,
  type WPEntry,
} from "@/lib/wordpress";
import {
  itemPath,
  sectionOf,
  type RoutedType,
} from "@/lib/wordpress/content-types";

export const revalidate = 3600;

type Item = WPEntry & { content: string; excerpt: string; date?: string };

/** Each routed type's items, in the order its listing page shows them. */
const LISTS: Record<RoutedType, () => Promise<Item[]>> = {
  post: async () => newestFirst(await getPosts()),
  project: getProjects,
  service: async () => sortByServiceOrder(await getServices()),
};

/** The routed type whose section lives at `/<segment>`, e.g. "blog" → post. */
const typeAt = (segment: string) =>
  (Object.keys(LISTS) as RoutedType[]).find(
    (t) => sectionOf(t).path === `/${segment}`,
  );

/** A WordPress page, plus the list of items when it's a section's listing. */
async function pageLines(slug: string) {
  const page = await getPage(slug);
  if (!page) return undefined;
  const type = typeAt(slug);
  const items = type ? await LISTS[type]() : [];
  const body = htmlToMarkdown(page.content, 0, SITE.url);
  return [
    `# ${page.title}`,
    `Source: ${absoluteUrl(`/${slug}`)}`,
    "",
    ...(body ? [body, ""] : []),
    ...items.map((i) => {
      const path = itemPath(type!, i.slug);
      return `- [${i.title}](${absoluteUrl(markdownPath(path))}): ${excerptOf(i, 160)}`;
    }),
  ];
}

/** A post, project or service at `/<section>/<slug>`. */
async function itemLines(section: string, slug: string) {
  const type = typeAt(section);
  const item = type && (await LISTS[type]()).find((i) => i.slug === slug);
  return item ? itemSection(type, item, 1) : undefined;
}

/** Pre-renders every page's Markdown, like the pages themselves. */
export async function generateStaticParams() {
  const pages = (await safe(getPages))
    .filter((p) => !p.isFrontPage)
    .map((p) => ({ path: [pageSlug(p)] }));
  const items = await Promise.all(
    (Object.keys(LISTS) as RoutedType[]).map(async (type) =>
      (await safe(LISTS[type])).map((i) => ({
        path: itemPath(type, i.slug).slice(1).split("/"),
      })),
    ),
  );
  return [...pages, ...items.flat()];
}

export async function GET(_req: Request, ctx: RouteContext<"/md/[...path]">) {
  const { path } = await ctx.params;
  const lines =
    path.length === 1
      ? await pageLines(path[0])
      : path.length === 2
        ? await itemLines(path[0], path[1])
        : undefined;
  if (!lines) return new Response("Not found\n", { status: 404 });
  return textResponse(lines, {
    "content-type": "text/markdown; charset=utf-8",
    vary: "Accept",
    link: `<${absoluteUrl(`/${path.join("/")}`)}>; rel="canonical"`,
  });
}
