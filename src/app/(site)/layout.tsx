import { MobileBar } from "@/components/site/mobile-bar";
import { RevealController } from "@/components/site/reveal-controller";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getCurrentYear, getSiteShell } from "@/lib/content/site";

/** Plantilla común de todas las páginas públicas. */
export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [shell, year] = await Promise.all([getSiteShell(), getCurrentYear()]);

  return (
    <>
      <SiteHeader shell={shell} />
      <main id="contenido" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter shell={shell} year={year} />
      <MobileBar shell={shell} />
      <RevealController />
    </>
  );
}
