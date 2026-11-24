import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/page/breadcrumbs";
import { JsonLd } from "@/components/page/json-ld";
import { PersonCard } from "@/components/page/person-card";
import { MediaImage } from "@/components/site/media-image";
import { CtaSection } from "@/components/home/sections-c";
import { fill } from "@/lib/content/format";
import { getDentistCards, getHomeContent } from "@/lib/content/home";
import { groupHours, toWeeklyHours } from "@/lib/content/hours";
import { getDentistDetail, getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";
import { absoluteUrl, openGraphFor } from "@/lib/seo";

/**
 * Navegación que espera al servidor: así una dirección inexistente responde
 * con un 404 real. Las páginas conocidas se generan al compilar y cargan igual de rápido.
 */
export const instant = false;

export async function generateStaticParams() {
  const dentists = await getDentistCards();
  return dentists.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/equipo/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [d, { settings }] = await Promise.all([getDentistDetail(slug), getSiteShell()]);
  if (!d) return {};
  const title = `${d.title} ${d.name}, ${d.specialty}`;
  const description = d.bio.slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/equipo/${slug}` },
    openGraph: openGraphFor(settings, { title, description }),
  };
}

/** Ficha de un especialista: retrato, presentación, tratamientos y horario por sede. */
export default async function DentistPage({ params }: PageProps<"/equipo/[slug]">) {
  const { slug } = await params;
  const [dentist, page, shell, home, everyone] = await Promise.all([
    getDentistDetail(slug),
    getSitePage("equipo"),
    getSiteShell(),
    getHomeContent(),
    getDentistCards(),
  ]);
  if (!dentist) notFound();

  const { settings, locations } = shell;
  const d = page.detail;
  const fullName = `${dentist.title} ${dentist.name}`;
  const others = everyone.filter((p) => p.slug !== dentist.slug);
  const byLocation = locations
    .map((loc) => ({ loc, blocks: dentist.schedule.filter((b) => b.locationSlug === loc.slug) }))
    .filter((x) => x.blocks.length > 0);

  return (
    <>
      <header className="page-gutter pt-6 pb-14 md:pt-10 md:pb-20">
        <div className="page-container">
          <Breadcrumbs
            label={settings.labels.breadcrumbLabel}
            items={[
              { label: settings.labels.home, href: "/" },
              { label: page.intro.title, href: "/equipo" },
              { label: fullName, href: `/equipo/${dentist.slug}` },
            ]}
          />
          <div className="mt-8 grid gap-10 md:mt-12 lg:grid-cols-12 lg:items-center lg:gap-8">
            <div data-reveal="image" className="overflow-hidden rounded-[2rem] bg-(--tint-1) lg:col-span-5">
              {dentist.photoPath ? (
                <MediaImage
                  image={{ src: dentist.photoPath, alt: fullName }}
                  ratio="4/5"
                  preload
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="mix-blend-multiply"
                />
              ) : (
                <div className="aspect-[4/5]" />
              )}
            </div>
            <div className="lg:col-span-6 lg:col-start-7">
              <h1 data-reveal className="text-[clamp(2.75rem,1.4rem+4.2vw,5rem)] leading-[1.02] tracking-[-0.015em]">
                {fullName}
              </h1>
              <p data-reveal className="mt-3 text-[1.25rem] font-medium text-brand">
                {dentist.specialty}
              </p>
              <p data-reveal className="mt-6 max-w-[52ch] text-[1.0625rem] leading-relaxed">
                {dentist.bio}
              </p>
              <dl data-reveal className="mt-8 grid max-w-[30rem] grid-cols-2 gap-6 rounded-[1.25rem] bg-paper-2 p-6">
                {dentist.license ? (
                  <div>
                    <dt className="text-small text-ink-soft">{d.licenseLabel}</dt>
                    <dd className="tabular mt-1 font-medium">{dentist.license}</dd>
                  </div>
                ) : null}
                {dentist.languages.length > 0 ? (
                  <div>
                    <dt className="text-small text-ink-soft">{d.languagesLabel}</dt>
                    <dd className="mt-1 font-medium">{dentist.languages.join(", ")}</dd>
                  </div>
                ) : null}
              </dl>
              {dentist.acceptsOnlineBooking ? (
                <Button asChild size="lg" className="mt-8 gap-3 pr-2 pl-7" data-reveal>
                  <Link href={`/reservar?dentista=${dentist.slug}`}>
                    {fill(d.bookLabel, { name: `${dentist.title} ${dentist.name.split(" ")[0]}` })}
                    <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white/15">
                      <ArrowUpRight className="size-4" />
                    </span>
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <section className="page-gutter pb-(--section)">
        <div className="page-container grid gap-12 lg:grid-cols-12 lg:gap-8">
          {dentist.services.length > 0 ? (
            <div data-reveal className="lg:col-span-6">
              <h2 className="text-head leading-[1.05]">{d.servicesHeading}</h2>
              <ul className="mt-8 flex flex-wrap gap-2">
                {dentist.services.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/servicios/${s.slug}`}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-paper-2 px-5 transition-colors duration-(--dur-tap) hover:bg-brand hover:text-brand-ink"
                    >
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {byLocation.length > 0 ? (
            <div data-reveal className="lg:col-span-5 lg:col-start-8">
              <h2 className="text-head leading-[1.05]">{d.scheduleHeading}</h2>
              <div className="mt-8 space-y-4">
                {byLocation.map(({ loc, blocks }) => (
                  <div key={loc.slug} className="rounded-[1.25rem] bg-paper-2 p-6">
                    <h3 className="text-[1.5rem] leading-tight">
                      <Link href={`/sedes/${loc.slug}`} className="underline-offset-4 hover:underline">
                        {loc.name}
                      </Link>
                    </h3>
                    <dl className="mt-3 space-y-1.5">
                      {groupHours(toWeeklyHours(blocks), settings.labels, { includeClosed: false }).map((r) => (
                        <div key={r.days} className="flex justify-between gap-6">
                          <dt className="text-ink-soft">{r.days}</dt>
                          <dd className="tabular text-right">{r.ranges.join(" · ")}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {others.length > 0 ? (
        <section aria-labelledby="resto-equipo" className="page-gutter pb-(--section)">
          <div className="page-container grid gap-8 lg:grid-cols-12">
            <h2 id="resto-equipo" data-reveal className="text-head leading-[1.05] lg:col-span-5">
              {d.othersHeading}
            </h2>
            <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:col-span-7">
              {others.map((p, i) => (
                <li key={p.slug} data-reveal>
                  <PersonCard person={p} index={i + 1} compact />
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
          "@type": "Person",
          name: fullName,
          jobTitle: dentist.specialty,
          description: dentist.bio,
          url: absoluteUrl(`/equipo/${dentist.slug}`),
          ...(dentist.photoPath ? { image: absoluteUrl(dentist.photoPath) } : {}),
          worksFor: { "@type": "Dentist", name: settings.name, url: absoluteUrl("/") },
          ...(dentist.languages.length ? { knowsLanguage: dentist.languages } : {}),
        }}
      />
    </>
  );
}
