import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { PageIntro } from "@/components/page/page-intro";
import { HelpBand } from "@/components/services/help-band";
import { ServiceRow } from "@/components/services/service-row";
import { CtaSection } from "@/components/home/sections-c";
import { getHomeContent } from "@/lib/content/home";
import { getServiceImages, getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("servicios"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/servicios" });
}

/** Tratamientos: agrupados por categoría, con foto, duración y precio de referencia. */
export default async function ServicesPage() {
  const [page, shell, home, images] = await Promise.all([getSitePage("servicios"), getSiteShell(), getHomeContent(), getServiceImages()]);
  const { settings, categories, services } = shell;
  const groups = categories
    .map((c) => ({ ...c, items: services.filter((s) => s.categorySlug === c.slug) }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <PageIntro
        intro={page.intro}
        crumbLabel={settings.labels.breadcrumbLabel}
        crumbs={[
          { label: settings.labels.home, href: "/" },
          { label: page.intro.title, href: "/servicios" },
        ]}
      />

      <div className="page-gutter pb-(--section)">
        <div className="page-container space-y-16 md:space-y-24">
          {groups.map((g) => (
            <section key={g.slug} aria-labelledby={`cat-${g.slug}`} className="grid gap-6 lg:grid-cols-12 lg:gap-8">
              <h2
                id={`cat-${g.slug}`}
                data-reveal
                className="text-[clamp(1.875rem,1.4rem+1.6vw,2.75rem)] leading-tight lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:col-span-4 lg:self-start"
              >
                {g.name}
              </h2>
              <ul data-reveal className="space-y-2 lg:col-span-8">
                {g.items.map((s) => (
                  <li key={s.slug}>
                    <ServiceRow service={s} image={images[s.slug] ?? null} units={home.services} settings={settings} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <HelpBand help={settings.servicesHelp} />
      <CtaSection content={home.cta} settings={settings} />
    </>
  );
}
