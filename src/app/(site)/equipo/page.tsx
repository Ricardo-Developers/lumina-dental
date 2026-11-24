import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { MediaImage } from "@/components/site/media-image";
import { PageIntro } from "@/components/page/page-intro";
import { CtaSection } from "@/components/home/sections-c";
import { getDentistCards, getHomeContent } from "@/lib/content/home";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

const TINTS = ["var(--tint-1)", "var(--tint-2)", "var(--tint-3)"];

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("equipo"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/equipo" });
}

/** El equipo: retratos grandes sobre tonos suaves, con especialidad y presentación. */
export default async function TeamPage() {
  const [page, shell, home, dentists] = await Promise.all([getSitePage("equipo"), getSiteShell(), getHomeContent(), getDentistCards()]);
  const { settings } = shell;

  return (
    <>
      <PageIntro
        intro={page.intro}
        crumbLabel={settings.labels.breadcrumbLabel}
        crumbs={[
          { label: settings.labels.home, href: "/" },
          { label: page.intro.title, href: "/equipo" },
        ]}
      />
      <section className="page-gutter pb-(--section)">
        <ul className="page-container grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {dentists.map((d, i) => (
            <li key={d.slug} data-reveal className={i % 3 === 1 ? "lg:mt-16" : ""}>
              <Link href={`/equipo/${d.slug}`} className="group block">
                <div className="photo-hover overflow-hidden rounded-[1.25rem]" style={{ backgroundColor: TINTS[i % TINTS.length] }}>
                  {d.photoPath ? (
                    <MediaImage
                      image={{ src: d.photoPath, alt: `${d.title} ${d.name}` }}
                      ratio="4/5"
                      sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                      className="mix-blend-multiply"
                    />
                  ) : (
                    <div className="aspect-[4/5]" />
                  )}
                </div>
                <h2 className="mt-5 text-[1.75rem] leading-tight group-hover:underline group-hover:underline-offset-4">
                  {d.title} {d.name}
                </h2>
                <p className="mt-1 font-medium text-brand">{d.specialty}</p>
                <p className="mt-2 max-w-[42ch] text-ink-soft">{d.bio}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <CtaSection content={home.cta} settings={settings} />
    </>
  );
}
