import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/site/media-image";
import type { HomeContent, ServiceCategory, ServiceSummary, SiteSettings } from "@/lib/content/types";
import { formatDuration, formatPrice } from "@/lib/content/format";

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

/** Duración y precio "desde" de un servicio, con icono de reloj. */
function ServiceMeta({ service, content, settings, light }: { service: ServiceSummary; content: HomeContent["services"]; settings: SiteSettings; light?: boolean }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-small ${light ? "text-white/90" : "text-ink-soft"}`}>
      <span className="inline-flex items-center gap-1.5">
        <Clock aria-hidden className="size-4" />
        {formatDuration(service.durationMinutes, content)}
      </span>
      {service.priceFrom !== null ? (
        <span className={`font-medium ${light ? "text-white" : "text-ink"}`}>
          {content.fromLabel} {formatPrice(service.priceFrom, settings)}
        </span>
      ) : null}
    </p>
  );
}

/**
 * Servicios en mosaico (referencia del cliente): sobre un fondo de tono suave,
 * tres tarjetas destacadas de estilos distintos (color, foto de fondo y ancha
 * con foto y texto). Qué servicios y con qué estilo se elige en el panel.
 */
export function ServicesSection({
  content,
  services,
  settings,
}: {
  content: HomeContent["services"];
  categories?: ServiceCategory[];
  services: ServiceSummary[];
  settings: SiteSettings;
}) {
  const servicesHref = settings.nav.find((n) => n.menu === "services")?.href ?? "/servicios";
  const featured = content.featured
    .map((f) => ({ ...f, service: services.find((s) => s.slug === f.slug) }))
    .filter((f): f is typeof f & { service: ServiceSummary } => Boolean(f.service));
  const arrow = "grid size-10 shrink-0 place-items-center rounded-full transition-transform duration-(--dur-tap) group-hover:-translate-y-0.5 group-hover:translate-x-0.5";

  return (
    <section aria-labelledby="inicio-servicios" className="page-gutter bg-paper-2 py-(--section)">
      <div className="page-container">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <h2 id="inicio-servicios" data-reveal className="max-w-[20ch] text-head leading-[1.05]">
              {content.heading}
            </h2>
            <p data-reveal className="mt-5 max-w-[52ch] text-ink-soft">
              {content.text}
            </p>
          </div>
          <Link
            href={servicesHref}
            className="inline-flex min-h-11 items-center gap-2 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
          >
            {content.linkLabel} <ArrowUpRight aria-hidden className="size-4" />
          </Link>
        </div>

        <div className="mt-12 grid gap-4 md:mt-16 md:grid-cols-12 md:gap-5">
          {featured.map(({ service, variant, image }) => {
            const href = `/servicios/${service.slug}`;

            if (variant === "photo" && image) {
              return (
                <Link
                  key={service.slug}
                  href={href}
                  data-reveal
                  className="group photo-hover relative isolate flex min-h-[22rem] flex-col justify-end overflow-hidden rounded-[1.25rem] p-7 text-white md:col-span-7 md:min-h-[26rem] md:p-8"
                >
                  <MediaImage image={image} fill sizes="(min-width: 768px) 58vw, 100vw" className="-z-10" />
                  <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[rgb(8_18_13/0.78)] via-[rgb(8_18_13/0.35)] to-transparent" /* taste-skill-ignore: velo neutro bajo texto sobre foto */ />
                  <span aria-hidden className={`${arrow} absolute top-6 right-6 bg-white/20 text-white`}>
                    <ArrowUpRight className="size-4" />
                  </span>
                  <h3 className="text-[2rem] leading-tight text-white">{service.name}</h3>
                  <p className="mt-2 max-w-[46ch] text-white/90">{service.summary}</p>
                  <div className="mt-4">
                    <ServiceMeta service={service} content={content} settings={settings} light />
                  </div>
                </Link>
              );
            }

            if (variant === "wide" && image) {
              return (
                <Link
                  key={service.slug}
                  href={href}
                  data-reveal
                  className="group photo-hover grid overflow-hidden rounded-[1.25rem] bg-paper md:col-span-12 md:grid-cols-2"
                >
                  <div className="relative min-h-[16rem] overflow-hidden md:min-h-[20rem]">
                    <MediaImage image={image} fill sizes="(min-width: 768px) 50vw, 100vw" />
                  </div>
                  <div className="relative flex flex-col p-7 md:p-10">
                    <span aria-hidden className={`${arrow} absolute top-6 right-6 bg-paper-2 text-brand md:top-8 md:right-8`}>
                      <ArrowUpRight className="size-4" />
                    </span>
                    <h3 className="pr-14 text-[2rem] leading-tight">{service.name}</h3>
                    <p className="mt-3 max-w-[46ch] text-ink-soft">{service.summary}</p>
                    <div className="mt-5">
                      <ServiceMeta service={service} content={content} settings={settings} />
                    </div>
                  </div>
                </Link>
              );
            }

            return (
              <Link
                key={service.slug}
                href={href}
                data-reveal
                className="group flex min-h-[22rem] flex-col justify-between rounded-[1.25rem] bg-paper-3 p-7 transition-colors duration-(--dur-in) hover:bg-[color-mix(in_oklab,var(--paper-3),var(--brand)_8%)] md:col-span-5 md:min-h-[26rem] md:p-8"
              >
                <div className="flex items-start justify-between gap-6">
                  <h3 className="text-[clamp(2rem,1.4rem+1.6vw,2.75rem)] leading-[1.08]">{service.name}</h3>
                  <span aria-hidden className={`${arrow} -mt-1 text-brand`}>
                    <ArrowUpRight className="size-5" />
                  </span>
                </div>
                <div>
                  <p className="max-w-[40ch] text-ink-soft">{service.summary}</p>
                  <div className="mt-4">
                    <ServiceMeta service={service} content={content} settings={settings} />
                  </div>
                </div>
              </Link>
            );
          })}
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
