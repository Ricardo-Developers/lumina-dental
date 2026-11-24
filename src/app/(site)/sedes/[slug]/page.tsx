import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HoursList } from "@/components/locations/hours-list";
import { Breadcrumbs } from "@/components/page/breadcrumbs";
import { JsonLd } from "@/components/page/json-ld";
import { PersonCard } from "@/components/page/person-card";
import { MediaImage } from "@/components/site/media-image";
import { OpenStatus } from "@/components/site/open-status";
import { CtaSection } from "@/components/home/sections-c";
import { directionsHref, fill, telHref } from "@/lib/content/format";
import { getHomeContent } from "@/lib/content/home";
import { osmEmbedUrl, osmPageUrl } from "@/lib/content/map";
import { getSitePage, getTeamByLocation } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";
import { absoluteUrl, openGraphFor } from "@/lib/seo";

const DAY_IDS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/**
 * Navegación que espera al servidor: así una dirección inexistente responde
 * con un 404 real. Las páginas conocidas se generan al compilar y cargan igual de rápido.
 */
export const instant = false;

export async function generateStaticParams() {
  const { locations } = await getSiteShell();
  return locations.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: PageProps<"/sedes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { settings, locations } = await getSiteShell();
  const loc = locations.find((l) => l.slug === slug);
  if (!loc) return {};
  const title = `${settings.labels.locationsHeading} ${loc.name}`;
  const description = `${loc.address}, ${loc.district}. ${loc.reference}.`;
  return {
    title,
    description,
    alternates: { canonical: `/sedes/${slug}` },
    openGraph: openGraphFor(settings, { title, description }),
  };
}

/** Una sede: foto, estado en vivo, horario, mapa sin clave y quién atiende ahí. */
export default async function LocationPage({ params }: PageProps<"/sedes/[slug]">) {
  const { slug } = await params;
  const [page, shell, home, teamByLocation] = await Promise.all([getSitePage("sedes"), getSiteShell(), getHomeContent(), getTeamByLocation()]);
  const { settings, locations } = shell;
  const loc = locations.find((l) => l.slug === slug);
  if (!loc) notFound();
  const d = page.detail;
  const team = teamByLocation[loc.slug] ?? [];

  return (
    <>
      <header className="page-gutter pt-6 pb-14 md:pt-10 md:pb-20">
        <div className="page-container">
          <Breadcrumbs
            label={settings.labels.breadcrumbLabel}
            items={[
              { label: settings.labels.home, href: "/" },
              { label: page.intro.title, href: "/sedes" },
              { label: loc.name, href: `/sedes/${loc.slug}` },
            ]}
          />
          <div className="mt-8 grid gap-6 md:mt-12 lg:grid-cols-12 lg:items-end lg:gap-8">
            <div className="lg:col-span-7">
              <h1 data-reveal className="text-[clamp(2.75rem,1.4rem+4.6vw,5.5rem)] leading-[1.02] tracking-[-0.015em]">
                {loc.name}
              </h1>
              <OpenStatus hours={loc.hours} closures={loc.closures} timeZone={settings.timezone} labels={settings.labels} className="mt-4" />
            </div>
            <div data-reveal className="flex flex-wrap items-center gap-x-6 gap-y-3 lg:col-span-5 lg:justify-end lg:pb-2">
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
            </div>
          </div>
          {loc.imagePath ? (
            <div data-reveal="image" className="relative mt-12 aspect-[4/3] overflow-hidden rounded-[2rem] md:mt-16 md:aspect-[21/9]">
              <MediaImage image={{ src: loc.imagePath, alt: `${settings.labels.locationsHeading} ${loc.name}` }} fill preload sizes="(min-width: 1440px) 90rem, 100vw" />
            </div>
          ) : null}
        </div>
      </header>

      <section className="page-gutter pb-(--section)">
        <div className="page-container grid gap-8 lg:grid-cols-12">
          <div data-reveal className="rounded-[1.25rem] bg-paper-2 p-6 md:p-8 lg:col-span-4">
            <h2 className="text-[1.75rem] leading-tight">{d.hoursHeading}</h2>
            <HoursList hours={loc.hours} settings={settings} className="mt-5" />
            <h2 className="mt-10 text-[1.75rem] leading-tight">{d.arriveHeading}</h2>
            <address className="mt-4 flex gap-3 not-italic">
              <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-soft" />
              <span>
                {loc.address}
                <span className="block text-ink-soft">{loc.reference}</span>
                <span className="block text-ink-soft">{loc.district}</span>
              </span>
            </address>
            <div className="mt-4 flex flex-wrap gap-x-6">
              <a
                href={directionsHref(loc.lat, loc.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
              >
                {settings.labels.directions} <ArrowUpRight aria-hidden className="size-4" />
              </a>
              <a
                href={osmPageUrl(loc.lat, loc.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 underline-offset-[6px] hover:underline"
              >
                {d.openMapLabel} <ArrowUpRight aria-hidden className="size-4" />
              </a>
            </div>
          </div>
          <div data-reveal className="min-h-[22rem] overflow-hidden rounded-[1.25rem] bg-paper-3 lg:col-span-8">
            <iframe
              title={fill(d.mapTitle, { name: loc.name })}
              src={osmEmbedUrl(loc.lat, loc.lng)}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full min-h-[22rem] w-full border-0"
            />
          </div>
        </div>
      </section>

      {team.length > 0 ? (
        <section aria-labelledby="equipo-sede" className="page-gutter pb-(--section)">
          <div className="page-container grid gap-8 lg:grid-cols-12">
            <h2 id="equipo-sede" data-reveal className="text-head leading-[1.05] lg:col-span-5">
              {d.teamHeading}
            </h2>
            <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:col-span-7">
              {team.map((p, i) => (
                <li key={p.slug} data-reveal>
                  <PersonCard person={p} index={i} compact />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <CtaSection content={home.cta} settings={settings} />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Dentist",
          name: `${settings.name} ${loc.name}`,
          url: absoluteUrl(`/sedes/${loc.slug}`),
          telephone: loc.phone,
          ...(loc.imagePath ? { image: absoluteUrl(loc.imagePath) } : {}),
          address: {
            "@type": "PostalAddress",
            streetAddress: loc.address,
            addressLocality: loc.district,
            addressCountry: settings.locale.split("-")[1] ?? "",
          },
          geo: { "@type": "GeoCoordinates", latitude: loc.lat, longitude: loc.lng },
          openingHoursSpecification: ([0, 1, 2, 3, 4, 5, 6] as const).flatMap((day) =>
            loc.hours[day].map((r) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAY_IDS[day], opens: r.start, closes: r.end })),
          ),
          parentOrganization: { "@type": "Organization", name: settings.name, url: absoluteUrl("/") },
        }}
      />
    </>
  );
}
