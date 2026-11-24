import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/site/media-image";
import type { HomeContent, ServiceCategory, ServiceSummary, SiteSettings } from "@/lib/content/types";
import { formatPrice } from "@/lib/content/format";

/**
 * Declaración: la hoja que sube sobre la portada. Frase grande en serifa,
 * un párrafo, el enlace a "cómo trabajamos" y tres valores con una foto
 * pequeña flotante. Esquinas superiores redondeadas para el efecto de hoja.
 */
export function IntroSection({ content }: { content: HomeContent["intro"] }) {
  return (
    <section
      aria-labelledby="inicio-intro"
      data-hero-cover
      className="page-gutter relative z-10 rounded-t-[2rem] bg-paper pt-20 pb-(--section) shadow-[0_-24px_48px_-32px_rgb(8_18_13/0.35)] md:pt-28" /* taste-skill-ignore: hoja que se desliza sobre la portada */
    >
      <div className="page-container">
        <h2 id="inicio-intro" data-reveal className="max-w-[24ch] text-[clamp(2rem,1.2rem+2.6vw,3.25rem)] leading-[1.12]">
          {content.statement}
        </h2>
        <p data-reveal className="mt-8 max-w-[52ch] text-ink-soft md:text-[1.25rem] md:leading-relaxed">
          {content.text}
        </p>
        <Link
          data-reveal
          href={content.link.href}
          className="mt-7 inline-flex min-h-11 items-center gap-2 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
        >
          {content.link.label} <ArrowUpRight aria-hidden className="size-4" />
        </Link>

        <div className="mt-14 grid gap-10 md:mt-20 md:grid-cols-12 md:items-center md:gap-8">
          <ul className="grid gap-8 sm:grid-cols-3 md:col-span-8 md:gap-6">
            {content.values.map((v) => (
              <li key={v.title} data-reveal className="border-t border-paper-3 pt-5">
                <h3 className="text-[1.375rem] leading-tight">{v.title}</h3>
                <p className="mt-2 text-small leading-relaxed text-ink-soft">{v.text}</p>
              </li>
            ))}
          </ul>
          <div className="md:col-span-3 md:col-start-10">
            <div
              data-reveal
              className="w-44 overflow-hidden rounded-[1.25rem] shadow-[0_24px_48px_-20px_rgb(8_18_13/0.35)] md:w-full md:max-w-[13rem]" /* taste-skill-ignore: foto flotante de la referencia del cliente */
            >
              <MediaImage image={content.image} ratio="1/1" sizes="13rem" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Servicios: a la izquierda título, frase y foto, fijos mientras se recorre
 * la lista (sticky); a la derecha la lista completa agrupada por categoría,
 * con duración y precio "desde" en la misma línea.
 */
export function ServicesSection({
  content,
  categories,
  services,
  settings,
}: {
  content: HomeContent["services"];
  categories: ServiceCategory[];
  services: ServiceSummary[];
  settings: SiteSettings;
}) {
  const groups = categories
    .map((c) => ({ ...c, items: services.filter((s) => s.categorySlug === c.slug) }))
    .filter((g) => g.items.length > 0);
  const servicesHref = settings.nav.find((n) => n.menu === "services")?.href ?? "/servicios";

  return (
    <section aria-labelledby="inicio-servicios" className="page-gutter pb-(--section)">
      <div className="page-container">
        <h2 id="inicio-servicios" data-reveal className="max-w-[22ch] text-head leading-[1.05]">
          {content.heading}
        </h2>
      </div>
      <div className="page-container mt-10 grid gap-12 md:mt-14 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-5">
          <div className="md:sticky md:top-[calc(var(--header-h)+2rem)]">
            <p data-reveal className="max-w-[40ch]">{content.text}</p>
            <Link
              href={servicesHref}
              className="mt-6 inline-flex min-h-11 items-center gap-2 font-medium underline-offset-4 hover:underline"
            >
              {content.linkLabel} <ArrowRight aria-hidden className="size-4" />
            </Link>
            <div data-reveal="image" className="photo-hover mt-8 hidden overflow-hidden md:block">
              <MediaImage image={content.image} ratio="4/3" sizes="(min-width: 768px) 40vw, 0px" />
            </div>
          </div>
        </div>

        <div className="md:col-span-7 lg:col-span-6 lg:col-start-7">
          {groups.map((g, gi) => (
            <div key={g.slug} data-reveal className={gi > 0 ? "mt-12" : ""}>
              <h3 className="font-sans text-small font-medium tracking-normal text-ink-soft">{g.name}</h3>
              <ul className="mt-2">
                {g.items.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/servicios/${s.slug}`}
                      className="group -mx-3 flex items-baseline justify-between gap-6 rounded-md px-3 py-3.5 transition-colors duration-(--dur-tap) hover:bg-paper-2"
                    >
                      <span className="min-w-0">
                        <span className="block text-[1.25rem] font-medium leading-snug group-hover:underline group-hover:underline-offset-4">
                          {s.name}
                        </span>
                        <span className="mt-1 block text-small text-ink-soft">{s.summary}</span>
                      </span>
                      <span className="tabular shrink-0 text-right">
                        {s.priceFrom !== null ? (
                          <span className="block">
                            {content.fromLabel} {formatPrice(s.priceFrom, settings)}
                          </span>
                        ) : null}
                        <span className="block text-small text-ink-soft">
                          {s.durationMinutes} {content.durationUnit}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Tecnología: "Close-up with column card". La radiografía a pantalla
 * completa y una ficha sólida del ancho de una columna con el todo.
 */
export function TechnologySection({ content, serviceSlug }: { content: HomeContent["technology"]; serviceSlug: string }) {
  const { card } = content;
  return (
    <section aria-labelledby="inicio-tecnologia" className="relative">
      <div className="relative h-[100svh] min-h-[36rem] overflow-hidden">
        <MediaImage image={content.background} fill sizes="100vw" />
      </div>
      <div className="absolute inset-0 grid grid-cols-4 items-end md:items-center md:px-(--gutter)">
        <div
          data-field="brand"
          data-reveal
          className="col-span-4 flex flex-col gap-4 rounded-t-md bg-brand p-6 text-brand-ink md:col-span-2 md:col-start-2 md:min-h-[52svh] md:rounded-md md:p-7 lg:col-span-1 lg:min-w-[19rem]"
        >
          <h2 id="inicio-tecnologia" className="text-sub leading-[1.05] tracking-[-0.01em]">
            {content.heading}
          </h2>
          <div className="flex gap-4 md:flex-col">
            <div className="w-24 shrink-0 md:w-full">
              <MediaImage image={card.image} ratio="3/2" sizes="(min-width: 768px) 22vw, 96px" />
            </div>
            <div>
              <p className="font-medium">{card.title}</p>
              <p className="mt-1 text-brand-muted">{card.line}</p>
              <p className="mt-3">{card.fact}</p>
            </div>
          </div>
          <Button asChild variant="gold" className="mt-auto w-full">
            <Link href={`/reservar?servicio=${encodeURIComponent(serviceSlug)}`}>{card.actionLabel}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
