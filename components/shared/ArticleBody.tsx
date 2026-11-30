// WordPress HTML as a readable article: headings get ids, and an "On this
// page" contents list sits beside the text once it has enough headings. A
// reading-progress bar runs along the top of the window for long reads.

import ReadingProgress from "./ReadingProgress";
import TableOfContents from "./TableOfContents";
import { withHeadingIds } from "@/lib/html";

/** Articles with at least this many h2/h3 headings get a contents list. */
const MIN_HEADINGS_FOR_CONTENTS = 3;

export default function ArticleBody({
  html,
  article = false,
}: {
  /** Sanitised WordPress HTML. */
  html: string;
  /**
   * A self-contained post, project or service: an <article>, with the
   * progress bar even when the text is too short for contents.
   */
  article?: boolean;
}) {
  const Tag = article ? "article" : "div";
  const { html: withIds, toc } = withHeadingIds(html);
  const hasContents = toc.length >= MIN_HEADINGS_FOR_CONTENTS;
  return (
    <>
      {(article || hasContents) && <ReadingProgress />}
      <div className={`show__body${hasContents ? "" : " show__body--solo"}`}>
        {hasContents && <TableOfContents items={toc} />}
        {/* data-article: what ReadingProgress measures against */}
        <Tag
          className="prose-edd show__article"
          data-article
          dangerouslySetInnerHTML={{ __html: withIds }}
        />
      </div>
    </>
  );
}
