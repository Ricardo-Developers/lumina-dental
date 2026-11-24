import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/page/breadcrumbs";
import { FaqList } from "@/components/page/faq-list";
import { JsonLd } from "@/components/page/json-ld";
import { PersonCard } from "@/components/page/person-card";
import { Prose } from "@/components/page/prose";
import { ServiceRow } from "@/components/services/service-row";
import { MediaImage } from "@/components/site/media-image";
import { CtaSection } from "@/components/home/sections-c";
import { formatDuration, formatPrice, whatsappHref } from "@/lib/content/format";
import { getHomeContent } from "@/lib/content/home";
import { getServiceDetail, getServiceImages, getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";
import { absoluteUrl, openGraphFor } from "@/lib/seo";

/**
 * Navegación que espera al servidor: así una dirección inexistente responde
 * con un 404 real. Las páginas conocidas se generan al compilar y cargan igual de rápido.
 */
export const instant = false;

export async function generateStaticParams() {
  const { services } = await getSiteShell();
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/servicios/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [service, { settings }] = await Promise.all([getServiceDetail(slug), getSiteShell()]);
  if (!service) return {};
  return {
    title: service.name,
    description: service.summary,
    alternates: { canonical: `/servicios/${slug}` },
    openGraph: openGraphFor(settings, { title: service.name, description: service.summary }),
  };
}

/** Un tratamiento: qué es, para quién, qué incluye, el proceso, quién lo hace y sus preguntas. */
export default async function ServicePage({ params }: PageProps<"/servicios/[slug]">) {
  const { slug } = await params;
  const [service, page, shell, home, images] = await Promise.all([
    getServiceDetail(slug),
    getSitePage("servicios"),
    getSiteShell(),
    getHomeContent(),
    getServiceImages(),
  ]);
  if (!service) notFound();

  const { settings, services } = shell;
  const d = page.detail;
  const sameCategory = services.filter((s) => s.categorySlug === service.categorySlug && s.slug !== service.slug);
  const related = (sameCategory.length > 0 ? sameCategory : services.filter((s) => s.slug !== service.slug)).slice(0, 3);
  const bookHref = `/reservar?servicio=${service.slug}`;

  return (
    <>
      <header className="page-gutter pt-6 pb-14 md:pt-10 md:pb-20">
        <div className="page-container">
          <Breadcrumbs
            label={settings.labels.breadcrumbLabel}
            items={[
              { label: settings.labels.home, href: "/" },
              { label: page.intro.title, href: "/servicios" },
              { label: service.name, href: `/servicios/${service.slug}` },
            ]}
          />
          <div className="mt-8 grid gap-10 md:mt-12 lg:grid-cols-12 lg:items-center lg:gap-8">
            <div className="lg:col-span-6">
              <h1 data-reveal className="max-w-[14ch] text-[clamp(2.75rem,1.4rem+4.2vw,5rem)] leading-[1.02] tracking-[-0.015em]">
                {service.name}
              </h1>
              <p data-reveal className="mt-6 max-w-[44ch] text-ink-soft md:text-[1.125rem]">
                {service.summary}
              </p>
              <dl data-reveal className="mt-8 grid max-w-[34rem] grid-cols-2 gap-6 rounded-[1.25rem] bg-paper-2 p-6">
                <div>
                  <dt className="text-small text-ink-soft">{d.durationLabel}</dt>
                  <dd className="mt-1 font-display text-[1.25rem] leading-tight sm:text-[1.625rem]">{formatDuration(service.durationMinutes, home.services)}</dd>
                </div>
                <div>
                  <dt className="text-small text-ink-soft">{d.priceLabel}</dt>
                  <dd className="mt-1 font-display text-[1.25rem] leading-tight sm:text-[1.625rem]">
                    {service.priceFrom !== null ? `${home.services.fromLabel} ${formatPrice(service.priceFrom, settings)}` : d.priceToEvaluate}
                  </dd>
                </div>
                {service.priceNote ? <p className="col-span-2 -mt-2 text-small text-ink-soft">{service.priceNote}</p> : null}
              </dl>
              <div data-reveal className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                {service.bookable ? (
                  <Button asChild size="lg" className="gap-3 pr-2 pl-7">
                    <Link href={bookHref}>
                      {d.bookLabel}
                      <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white/15">
                        <ArrowUpRight className="size-4" />
                      </span>
                    </Link>
                  </Button>
                ) : null}
                <a
                  href={whatsappHref(settings.contact.whatsapp, settings.contact.whatsappMessage)}
                  className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
                >
                  {settings.labels.whatsapp} <ArrowUpRight aria-hidden className="size-4" />
                </a>
              </div>
            </div>
            {service.imagePath ? (
              <div data-reveal="image" className="overflow-hidden rounded-[2rem] lg:col-span-5 lg:col-start-8">
                <MediaImage image={{ src: service.imagePath, alt: service.name }} ratio="4/5" preload sizes="(min-width: 1024px) 40vw, 100vw" />
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* Qué es · para quién · qué incluye */}
      <section className="page-gutter pb-(--section)">
        <div className="page-container grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div data-reveal className="lg:col-span-7">
            <Prose>{service.description}</Prose>
          </div>
          <aside className="space-y-4 lg:col-span-4 lg:col-start-9">
            {[
              { heading: d.forWhoHeading, items: service.details.forWho },
              { heading: d.includesHeading, items: service.details.includes },
            ]
              .filter((b) => b.items.length > 0)
              .map((b) => (
                <div key={b.heading} data-reveal className="rounded-[1.25rem] bg-paper-2 p-6 md:p-8">
                  <h2 className="text-[1.5rem] leading-tight">{b.heading}</h2>
                  <ul className="mt-4 space-y-3">
                    {b.items.map((item) => (
                      <li key={item} className="flex gap-3">
                        <Check aria-hidden className="mt-1 size-4 shrink-0 text-brand" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </aside>
        </div>
      </section>

      {/* Proceso en pasos */}
      {service.details.steps.length > 0 ? (
        <section aria-labelledby="proceso" className="page-gutter bg-(--tint-1) py-(--section)">
          <div className="page-container">
            <h2 id="proceso" data-reveal className="text-head leading-[1.05]">
              {d.stepsHeading}
            </h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {service.details.steps.map((step, i) => (
                <li key={step.title} data-reveal>
                  <span aria-hidden className="grid size-11 place-items-center rounded-full bg-brand font-medium text-brand-ink">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-[1.625rem] leading-tight">{step.title}</h3>
                  <p className="mt-2 max-w-[34ch] text-ink-soft">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {/* Quién lo realiza */}
      {service.dentists.length > 0 ? (
        <section aria-labelledby="quien" className="page-gutter py-(--section)">
          <div className="page-container grid gap-8 lg:grid-cols-12">
            <h2 id="quien" data-reveal className="text-head leading-[1.05] lg:col-span-5">
              {d.teamHeading}
            </h2>
            <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:col-span-7">
              {service.dentists.map((p, i) => (
                <li key={p.slug} data-reveal>
                  <PersonCard person={p} index={i} compact />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Preguntas */}
      {service.details.faqs.length > 0 ? (
        <section aria-labelledby="preguntas-servicio" className={`page-gutter pb-(--section) ${service.dentists.length === 0 ? "pt-(--section)" : ""}`}>
          <div className="page-container grid gap-8 lg:grid-cols-12">
            <h2 id="preguntas-servicio" data-reveal className="text-head leading-[1.05] lg:col-span-5">
              {d.faqHeading}
            </h2>
            <div data-reveal className="lg:col-span-7">
              <FaqList items={service.details.faqs} group="servicio-faq" />
            </div>
          </div>
        </section>
      ) : null}

      {/* Otros tratamientos */}
      {related.length > 0 ? (
        <section aria-labelledby="relacionados" className="page-gutter pb-(--section)">
          <div className="page-container grid gap-8 lg:grid-cols-12">
            <h2 id="relacionados" data-reveal className="text-head leading-[1.05] lg:col-span-5">
              {d.relatedHeading}
            </h2>
            <ul data-reveal className="space-y-2 lg:col-span-7">
              {related.map((s) => (
                <li key={s.slug}>
                  <ServiceRow service={s} image={images[s.slug] ?? null} units={home.services} settings={settings} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <CtaSection content={home.cta} settings={settings} />

      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Service",
            name: service.name,
            serviceType: service.categoryName,
            provider: { "@type": "Dentist", name: settings.name, url: absoluteUrl("/") },
            description: service.summary,
            url: absoluteUrl(`/servicios/${service.slug}`),
            ...(service.imagePath ? { image: absoluteUrl(service.imagePath) } : {}),
            ...(service.priceFrom !== null
              ? { offers: { "@type": "Offer", price: service.priceFrom, priceCurrency: settings.currency } }
              : {}),
          },
          ...(service.details.faqs.length > 0
            ? [
                {
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity: service.details.faqs.map((f) => ({
                    "@type": "Question",
                    name: f.question,
                    acceptedAnswer: { "@type": "Answer", text: f.answer },
                  })),
                },
              ]
            : []),
        ]}
      />
    </>
  );
}
