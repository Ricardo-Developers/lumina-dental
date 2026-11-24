import type { Metadata } from "next";
import { MobileBar } from "@/components/site/mobile-bar";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { NotFoundView } from "@/components/page/not-found-view";
import { getSitePage } from "@/lib/content/pages";
import { getCurrentYear, getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getSitePage("errores");
  return { title: page.notFound.title, robots: { index: false } };
}

/** 404 para cualquier dirección que no existe: con la cabecera y el pie del sitio. */
export default async function NotFound() {
  const [page, shell, year] = await Promise.all([getSitePage("errores"), getSiteShell(), getCurrentYear()]);
  return (
    <>
      <SiteHeader shell={shell} />
      <main id="contenido" tabIndex={-1} className="outline-none">
        <NotFoundView content={page.notFound} />
      </main>
      <SiteFooter shell={shell} year={year} />
      <MobileBar shell={shell} />
    </>
  );
}
