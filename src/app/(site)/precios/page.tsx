import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { PageIntro } from "@/components/page/page-intro";
import { PaymentsSection } from "@/components/home/payments";
import { CtaSection } from "@/components/home/sections-c";
import { formatDuration, formatPrice } from "@/lib/content/format";
import { getHomeContent } from "@/lib/content/home";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("precios"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/precios" });
}

/** Precios de referencia: tres reglas de cobro y una tabla por categoría. */
export default async function PricesPage() {
  const [page, shell, home] = await Promise.all([getSitePage("precios"), getSiteShell(), getHomeContent()]);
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
          { label: page.intro.title, href: "/precios" },
        ]}
      />

      <section className="page-gutter pb-16 md:pb-24">
        <ul className="page-container grid gap-4 md:grid-cols-3 md:gap-6">
          {page.notes.map((n) => (
            <li key={n.title} data-reveal className="rounded-[1.25rem] bg-paper-2 p-6 md:p-8">
              <h2 className="text-[1.5rem] leading-tight">{n.title}</h2>
              <p className="mt-3 text-ink-soft">{n.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="page-gutter pb-(--section)">
        <div className="page-container space-y-14 md:space-y-20">
          {groups.map((g) => (
            <div key={g.slug} data-reveal className="grid gap-6 lg:grid-cols-12 lg:gap-8">
              <h2 id={`precios-${g.slug}`} className="text-[clamp(1.875rem,1.4rem+1.6vw,2.75rem)] leading-tight lg:col-span-4">
                {g.name}
              </h2>
              {/* Tabla real: lectores de pantalla anuncian columna y fila */}
              <table aria-labelledby={`precios-${g.slug}`} className="w-full border-separate border-spacing-y-1 lg:col-span-8">
                <thead>
                  <tr className="text-left text-small text-ink-soft">
                    <th scope="col" className="px-4 pb-2 font-normal">{page.columnTreatment}</th>
                    <th scope="col" className="hidden px-4 pb-2 font-normal sm:table-cell">{page.columnDuration}</th>
                    <th scope="col" className="px-4 pb-2 text-right font-normal">{page.columnPrice}</th>
                  </tr>
                </thead>
                <tbody>
                  {g.items.map((s) => (
                    <tr key={s.slug} className="group bg-paper-2 transition-colors duration-(--dur-tap) hover:bg-paper-3">
                      <th scope="row" className="rounded-l-[0.875rem] px-4 py-4 text-left font-normal">
                        <Link href={`/servicios/${s.slug}`} className="font-display text-[1.25rem] leading-tight underline-offset-4 hover:underline">
                          {s.name}
                        </Link>
                      </th>
                      <td className="tabular hidden px-4 py-4 text-ink-soft sm:table-cell">{formatDuration(s.durationMinutes, home.services)}</td>
                      <td className="tabular rounded-r-[0.875rem] px-4 py-4 text-right font-medium whitespace-nowrap">
                        {s.priceFrom !== null ? formatPrice(s.priceFrom, settings) : page.toEvaluate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </section>

      <div className="bg-paper-2">
        <PaymentsSection content={home.payments} />
      </div>
      <CtaSection content={home.cta} settings={settings} />
    </>
  );
}
