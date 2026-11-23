import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/site/media-image";
import type { HomeContent, ServiceCategory, ServiceSummary, SiteSettings } from "@/lib/content/types";
import { formatPrice } from "@/lib/content/format";

/**
 * Intro: "Right-half paragraph, lone photo". Sin titular: un párrafo
 * grande en la mitad derecha; una foto cuadrada colgando a la izquierda y
 * una nota corta junto a ella.
 */
export function IntroSection({ content }: { content: HomeContent["intro"] }) {
  return (
    <div className="page-gutter py-(--section)">
      <div className="grid grid-cols-12 gap-x-4 gap-y-10">
        <p className="col-span-12 text-[1.375rem] leading-[1.3] tracking-[-0.01em] md:col-span-6 md:col-start-7 md:indent-[3em] md:text-[clamp(1.5rem,2.2vw,2.125rem)] md:leading-[1.25]">
          {content.text}
        </p>
        <div className="col-span-8 col-start-5 md:col-span-3 md:col-start-1 md:-mt-16">
          <MediaImage image={content.image} ratio="1/1" sizes="(min-width: 768px) 25vw, 66vw" />
        </div>
        <p className="col-span-4 col-start-1 row-start-2 self-end text-small text-ink-soft md:col-span-2 md:row-start-auto md:self-start md:pt-24">
          {content.note}
        </p>
      </div>
    </div>
  );
}

/**
 * Servicios: "Statement, table pushed right". Titular a todo lo ancho;
 * la tabla de tratamientos empujada a la derecha; una foto vertical abajo
 * a la izquierda. Filas separadas solo por espacio.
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
  const catName = Object.fromEntries(categories.map((c) => [c.slug, c.name]));
  const ordered = categories.flatMap((c) => services.filter((s) => s.categorySlug === c.slug));
  const servicesHref = settings.nav.find((n) => n.menu === "services")?.href ?? "/servicios";

  return (
    <section aria-labelledby="inicio-servicios" className="page-gutter pb-(--section)">
      <h2
        id="inicio-servicios"
        className="max-w-[18ch] text-[clamp(2.25rem,9vw,4.25rem)] leading-[0.98] md:indent-[3vw] md:text-[clamp(2.5rem,4.5vw,4.25rem)]"
      >
        {content.heading}
      </h2>
      <div className="mt-16 grid grid-cols-12 gap-x-4 gap-y-12 md:mt-24">
        <div className="col-span-7 col-start-6 row-start-2 md:col-span-4 md:col-start-1 md:row-start-1 md:self-end">
          <MediaImage image={content.image} ratio="4/5" sizes="(min-width: 768px) 30vw, 60vw" />
        </div>
        <p className="col-span-1 col-start-6 hidden pt-1 text-small text-ink-soft lg:block">{content.tableLabel}</p>
        <div className="col-span-12 md:col-span-7 md:col-start-6 lg:col-span-5 lg:col-start-8">
          <ul>
            {ordered.map((s, i) => {
              const firstOfGroup = i === 0 || ordered[i - 1]!.categorySlug !== s.categorySlug;
              const newGroup = i > 0 && firstOfGroup;
              return (
                <li key={s.slug} className={newGroup ? "mt-8" : ""}>
                  <Link
                    href={`/servicios/${s.slug}`}
                    className="group -mx-2 grid grid-cols-[1fr_auto] items-baseline gap-x-4 rounded-md px-2 py-2.5 transition-colors duration-(--dur-tap) hover:bg-paper-2"
                  >
                    <span>
                      {firstOfGroup ? <span className="block text-small text-ink-soft">{catName[s.categorySlug]}</span> : null}
                      <span className="block font-medium group-hover:underline group-hover:underline-offset-4">{s.name}</span>
                    </span>
                    <span className="tabular text-right text-ink-soft">
                      {s.durationMinutes} {content.durationUnit}
                      {s.priceFrom !== null ? (
                        <span className="block text-ink">
                          {content.fromLabel} {formatPrice(s.priceFrom, settings)}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href={servicesHref}
            className="mt-8 inline-flex min-h-11 items-center gap-2 font-medium underline-offset-4 hover:underline"
          >
            {content.linkLabel} <ArrowRight aria-hidden className="size-4" />
          </Link>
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
          className="col-span-4 flex flex-col gap-4 rounded-t-md bg-brand p-6 text-brand-ink md:col-span-1 md:col-start-2 md:min-h-[52svh] md:rounded-md md:p-7 lg:min-w-[19rem]"
        >
          <h2 id="inicio-tecnologia" className="text-[1.875rem] leading-none tracking-[-0.03em] md:text-[2.125rem]">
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
