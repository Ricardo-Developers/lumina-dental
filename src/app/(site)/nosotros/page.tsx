import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageIntro } from "@/components/page/page-intro";
import { PersonCard } from "@/components/page/person-card";
import { MediaImage } from "@/components/site/media-image";
import { CtaSection } from "@/components/home/sections-c";
import { StatsSection } from "@/components/home/sections-d";
import { getDentistCards, getHomeContent } from "@/lib/content/home";
import { getSitePage } from "@/lib/content/pages";
import { getCurrentYear, getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("nosotros"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/nosotros" });
}

/** Nosotros: la historia, lo que no negociamos, la tecnología, las cifras y el equipo. */
export default async function AboutPage() {
  const [page, shell, home, dentists, year] = await Promise.all([
    getSitePage("nosotros"),
    getSiteShell(),
    getHomeContent(),
    getDentistCards(),
    getCurrentYear(),
  ]);
  const { settings, services, locations } = shell;

  return (
    <>
      <PageIntro
        intro={page.intro}
        crumbLabel={settings.labels.breadcrumbLabel}
        crumbs={[
          { label: settings.labels.home, href: "/" },
          { label: page.intro.title, href: "/nosotros" },
        ]}
      />

      {/* Historia */}
      <section aria-labelledby="historia" className="page-gutter pb-(--section)">
        <div className="page-container grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
          <div className="lg:col-span-6">
            <h2 id="historia" data-reveal className="text-head leading-[1.05]">
              {page.story.heading}
            </h2>
            {page.story.paragraphs.map((p) => (
              <p key={p.slice(0, 24)} data-reveal className="mt-6 max-w-[56ch] text-[1.0625rem] leading-relaxed">
                {p}
              </p>
            ))}
          </div>
          <div data-reveal="image" className="overflow-hidden rounded-[2rem] lg:col-span-5 lg:col-start-8">
            <MediaImage image={page.story.image} ratio="4/5" sizes="(min-width: 1024px) 40vw, 100vw" />
          </div>
        </div>
      </section>

      {/* Principios */}
      <section aria-labelledby="principios" className="page-gutter bg-(--tint-1) py-(--section)">
        <div className="page-container">
          <h2 id="principios" data-reveal className="max-w-[18ch] text-head leading-[1.05]">
            {page.principles.heading}
          </h2>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {page.principles.items.map((item) => (
              <li key={item.title} data-reveal className="rounded-[1.25rem] bg-paper p-6 md:p-8">
                <h3 className="text-[1.5rem] leading-tight">{item.title}</h3>
                <p className="mt-2 text-ink-soft">{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Tecnología */}
      <section aria-labelledby="tecnologia" className="page-gutter py-(--section)">
        <div className="page-container grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
          <div data-reveal="image" className="overflow-hidden rounded-[2rem] lg:col-span-6">
            <MediaImage image={page.technology.image} ratio="4/3" sizes="(min-width: 1024px) 45vw, 100vw" />
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <h2 id="tecnologia" data-reveal className="text-head leading-[1.05]">
              {page.technology.heading}
            </h2>
            <p data-reveal className="mt-5 max-w-[44ch] text-ink-soft md:text-[1.125rem]">
              {page.technology.text}
            </p>
            <ul className="mt-8 space-y-6">
              {page.technology.items.map((item) => (
                <li key={item.title} data-reveal>
                  <h3 className="text-[1.375rem] leading-tight">{item.title}</h3>
                  <p className="mt-1 text-ink-soft">{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="bg-paper-2">
        <StatsSection
          content={home.stats}
          year={year}
          counts={{ dentists: dentists.length, services: services.length, locations: locations.length }}
        />
      </div>

      {/* Equipo */}
      <section aria-labelledby="personas" className="page-gutter py-(--section)">
        <div className="page-container grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <h2 id="personas" data-reveal className="text-head leading-[1.05]">
              {page.team.heading}
            </h2>
            <p data-reveal className="mt-5 max-w-[40ch] text-ink-soft">
              {page.team.text}
            </p>
            <Link
              href={page.team.link.href}
              className="mt-6 inline-flex min-h-11 items-center gap-1.5 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
            >
              {page.team.link.label} <ArrowUpRight aria-hidden className="size-4" />
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:col-span-7 lg:col-start-6">
            {dentists.map((p, i) => (
              <li key={p.slug} data-reveal>
                <PersonCard person={p} index={i} compact />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaSection content={home.cta} settings={settings} />
    </>
  );
}
