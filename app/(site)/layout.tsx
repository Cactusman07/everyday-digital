// Every page except the home page and landing pages: the logo and menu, then
// the page in #root, which fades from one page to the next (PageTransition).

import InnerHeader from "@/components/layout/InnerHeader";
import PageTransition from "@/components/layout/PageTransition";
import SiteMenu from "@/components/layout/SiteMenu";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <InnerHeader />
      <SiteMenu />
      <main id="root" tabIndex={-1}>
        <PageTransition>{children}</PageTransition>
      </main>
    </>
  );
}
