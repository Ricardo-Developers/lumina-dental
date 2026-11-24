import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HoursList } from "@/components/locations/hours-list";
import { PageIntro } from "@/components/page/page-intro";
import { MediaImage } from "@/components/site/media-image";
import { OpenStatus } from "@/components/site/open-status";
import { CtaSection } from "@/components/home/sections-c";
import { directionsHref, fill, telHref } from "@/lib/content/format";
import { getHomeContent } from "@/lib/content/home";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("sedes"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/sedes" });
}

/** Sedes: una fila amplia por sede, foto y datos alternando de lado. */
export default async function LocationsPage() {
  const [page, shell, home] = await Promise.all([getSitePage("sedes"), getSiteShell(), getHomeContent()]);
  const { settings, locations } = shell;
  const d = page.detail;

  return (
    <>
      <PageIntro
        intro={page.intro}
        crumbLabel={settings.labels.breadcrumbLabel}
        crumbs={[
          { label: settings.labels.home, href: "/" },
          { label: page.intro.title, href: "/sedes" },
        ]}
      />
      <div className="page-gutter pb-(--section)">
        <div className="page-container space-y-16 md:space-y-28">
          {locations.map((loc, i) => (
            <section key={loc.slug} aria-labelledby={`sede-${loc.slug}`} className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-8">
              <div
                data-reveal="image"
                className={`photo-hover overflow-hidden rounded-[2rem] lg:col-span-7 ${i % 2 === 1 ? "lg:order-2 lg:col-start-6" : ""}`}
              >
                {loc.imagePath ? (
                  <Link href={`/sedes/${loc.slug}`} tabIndex={-1} aria-hidden>
                    <MediaImage image={{ src: loc.imagePath, alt: "" }} ratio="4/3" sizes="(min-width: 1024px) 55vw, 100vw" />
                  </Link>
                ) : (
                  <div className="aspect-[4/3] bg-paper-2" />
                )}
              </div>
              <div data-reveal className={`lg:col-span-4 ${i % 2 === 1 ? "lg:order-1" : "lg:col-start-9"}`}>
                <h2 id={`sede-${loc.slug}`} className="text-[clamp(2.25rem,1.6rem+2vw,3.5rem)] leading-tight">
                  <Link href={`/sedes/${loc.slug}`} className="underline-offset-4 hover:underline">
                    {loc.name}
                  </Link>
                </h2>
                <OpenStatus hours={loc.hours} closures={loc.closures} timeZone={settings.timezone} labels={settings.labels} className="mt-3 text-small" />
                <address className="mt-6 flex gap-3 not-italic">
                  <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-soft" />
                  <span>
                    {loc.address}
                    <span className="block text-ink-soft">{loc.reference}</span>
                  </span>
                </address>
                <HoursList hours={loc.hours} settings={settings} className="mt-6" />
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Button asChild size="lg" className="gap-3 pr-2 pl-7">
                    <Link href={`/reservar?sede=${loc.slug}`}>
                      {fill(d.bookLabel, { name: loc.name })}
                      <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white/15">
                        <ArrowUpRight className="size-4" />
                      </span>
                    </Link>
                  </Button>
                  <a href={telHref(loc.phone)} className="tabular inline-flex min-h-11 items-center underline-offset-[6px] hover:underline">
                    {loc.phoneDisplay}
                  </a>
                  <a
                    href={directionsHref(loc.lat, loc.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
                  >
                    {settings.labels.directions} <ArrowUpRight aria-hidden className="size-4" />
                  </a>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
      <CtaSection content={home.cta} settings={settings} />
    </>
  );
}
