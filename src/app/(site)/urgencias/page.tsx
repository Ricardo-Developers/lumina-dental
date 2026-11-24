import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight, Phone, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageIntro } from "@/components/page/page-intro";
import { OpenStatus } from "@/components/site/open-status";
import { telHref, whatsappHref } from "@/lib/content/format";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("urgencias"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/urgencias" });
}

/**
 * Urgencias: primero cómo contactarnos ya, después cuándo ir a un hospital
 * (lo más importante, arriba), qué atendemos y qué hacer mientras llegas.
 */
export default async function EmergencyPage() {
  const [page, shell] = await Promise.all([getSitePage("urgencias"), getSiteShell()]);
  const { settings, locations } = shell;

  return (
    <>
      <PageIntro
        intro={page.intro}
        crumbLabel={settings.labels.breadcrumbLabel}
        crumbs={[
          { label: settings.labels.home, href: "/" },
          { label: page.intro.title, href: "/urgencias" },
        ]}
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg" className="gap-2.5 px-7">
            <a href={telHref(settings.contact.phone)}>
              <Phone aria-hidden className="size-4" />
              {page.callLabel}
            </a>
          </Button>
          <Button asChild size="lg" variant="gold" className="px-7">
            <a href={whatsappHref(settings.contact.whatsapp, page.whatsappMessage)}>{page.whatsappLabel}</a>
          </Button>
        </div>
      </PageIntro>

      {/* Señales de alarma: van primero */}
      <section aria-labelledby="alarma" className="page-gutter pb-16 md:pb-24">
        <div
          data-reveal
          className="page-container grid gap-6 rounded-[2rem] bg-[color-mix(in_oklab,var(--danger),var(--paper)_90%)] p-8 md:p-12 lg:grid-cols-12"
        >
          <div className="lg:col-span-5">
            <TriangleAlert aria-hidden className="size-7 text-danger" />
            <h2 id="alarma" className="mt-4 text-[clamp(1.75rem,1.3rem+1.4vw,2.5rem)] leading-tight">
              {page.warning.heading}
            </h2>
            <p className="mt-3 text-ink-soft">{page.warning.text}</p>
          </div>
          <ul className="space-y-3 lg:col-span-6 lg:col-start-7 lg:self-center">
            {page.warning.items.map((item) => (
              <li key={item} className="flex gap-3 text-[1.0625rem]">
                <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-danger" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Qué atendemos */}
      <section aria-labelledby="casos" className="page-gutter pb-(--section)">
        <div className="page-container">
          <h2 id="casos" data-reveal className="text-head leading-[1.05]">
            {page.cases.heading}
          </h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {page.cases.items.map((c) => (
              <li key={c.title} data-reveal className="rounded-[1.25rem] bg-paper-2 p-6">
                <h3 className="text-[1.375rem] leading-tight">{c.title}</h3>
                <p className="mt-2 text-ink-soft">{c.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Mientras llegas */}
      <section aria-labelledby="mientras" className="page-gutter bg-(--tint-1) py-(--section)">
        <div className="page-container grid gap-10 lg:grid-cols-12 lg:gap-8">
          <h2 id="mientras" data-reveal className="text-head leading-[1.05] lg:col-span-4">
            {page.steps.heading}
          </h2>
          <ul className="space-y-8 lg:col-span-7 lg:col-start-6">
            {page.steps.items.map((s) => (
              <li key={s.title} data-reveal>
                <h3 className="text-[1.5rem] leading-tight">{s.title}</h3>
                <p className="mt-2 max-w-[56ch] text-ink-soft">{s.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Sedes con estado en vivo */}
      <section aria-labelledby="sedes-urgencia" className="page-gutter py-(--section)">
        <div className="page-container">
          <h2 id="sedes-urgencia" data-reveal className="text-head leading-[1.05]">
            {settings.labels.locationsHeading}
          </h2>
          <ul className="mt-10 grid gap-4 md:grid-cols-2 md:gap-6">
            {locations.map((loc) => (
              <li key={loc.slug} data-reveal className="flex flex-wrap items-center justify-between gap-4 rounded-[1.25rem] bg-paper-2 p-6 md:p-8">
                <div>
                  <h3 className="text-[1.75rem] leading-tight">
                    <Link href={`/sedes/${loc.slug}`} className="underline-offset-4 hover:underline">
                      {loc.name}
                    </Link>
                  </h3>
                  <OpenStatus hours={loc.hours} closures={loc.closures} timeZone={settings.timezone} labels={settings.labels} className="mt-2 text-small" />
                </div>
                <a
                  href={telHref(loc.phone)}
                  className="tabular inline-flex min-h-11 items-center gap-2 rounded-full bg-paper px-5 font-medium transition-colors duration-(--dur-tap) hover:bg-brand hover:text-brand-ink"
                >
                  <Phone aria-hidden className="size-4" />
                  {loc.phoneDisplay}
                  <ArrowUpRight aria-hidden className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
