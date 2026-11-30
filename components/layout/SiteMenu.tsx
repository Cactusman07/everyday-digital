// The menu button, top right. Its WordPress pages stream in inside their own
// Suspense boundary so the page never waits for them; until then (or if
// WordPress is down) the same button renders with no items.

import { Suspense } from "react";
import { MENU_EXCLUDED_PATHS } from "@/lib/navigation";
import { getPages, pageSlug, safe } from "@/lib/wordpress";
import NavMenu, { type MenuItem } from "./NavMenu";

/** The menu, built from the WordPress pages. */
async function MenuFromWordPress() {
  const pages = await safe(getPages);
  const items: MenuItem[] = pages
    .filter((p) => !p.isFrontPage)
    .map((p) => ({ href: `/${pageSlug(p)}`, label: p.title }))
    .filter((i) => !MENU_EXCLUDED_PATHS.includes(i.href));
  return <NavMenu items={items.length ? items : null} />;
}

export default function SiteMenu() {
  return (
    <div id="menu" className="absolute top-0 right-5">
      <Suspense fallback={<NavMenu items={null} />}>
        <MenuFromWordPress />
      </Suspense>
    </div>
  );
}
