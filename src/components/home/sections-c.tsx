import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/site/media-image";
import { OpenStatus } from "@/components/site/open-status";
import type { Faq } from "@/lib/content/home";
import { directionsHref, formatPrice, telHref, whatsappHref } from "@/lib/content/format";
import type { HomeContent, LocationSummary, ServiceCategory, ServiceSummary, SiteSettings } from "@/lib/content/types";
import { toMinutes } from "@/lib/time/opening";

/**
 * Precios: "Prices like a menu". Grupos con nombre; cada fila con el
 * tratamiento a la izquierda y el precio a la derecha, unidos solo por
 * espacio; la moneda una vez por grupo.
 */
export function PricingSection({
  content,
  categories,
  services,
  settings,
}: {
  content: HomeContent["pricing"];
  categories: ServiceCategory[];
  services: ServiceSummary[];
  settings: SiteSettings;
}) {
  const groups = categories
    .map((c) => ({ ...c, items: services.filter((s) => s.categorySlug === c.slug && s.priceFrom !== null) }))
    .filter((g) => g.items.length > 0);

  return (
    <section aria-labelledby="inicio-precios" className="page-gutter py-(--section)">
      <div className="grid grid-cols-12 gap-x-4 gap-y-10">
        <div className="col-span-12 md:col-span-3">
          <h2 id="inicio-precios" className="text-head leading-[1.05]">
            {content.heading}
          </h2>
          <p className="mt-4 max-w-[34ch] text-ink-soft">{content.note}</p>
          <div className="mt-8 hidden w-full md:block">
            <MediaImage image={content.image} ratio="4/5" sizes="25vw" />
          </div>
        </div>
        <div className="col-span-12 md:col-span-8 md:col-start-5 md:columns-2 md:gap-16">
          {groups.map((g, gi) => (
            <div key={g.slug} className={`break-inside-avoid ${gi > 0 ? "mt-10" : ""} md:mt-0 md:mb-12`}>
              <h3 className="font-sans text-sub font-medium tracking-normal">
                {g.name} <span className="text-small font-normal text-ink-soft">· {settings.currency}</span>
              </h3>
              <ul className="mt-4 space-y-5">
                {g.items.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/servicios/${s.slug}`} className="group block">
                      <span className="flex items-baseline justify-between gap-6 text-body">
                        <span className="group-hover:underline group-hover:underline-offset-4">{s.name}</span>
                        <span className="tabular shrink-0">{formatPrice(s.priceFrom!, settings).replace(settings.currency, "").trim()}</span>
                      </span>
                      <span className="mt-1 block max-w-[36ch] text-ink-soft">{s.summary}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <Link href="/precios" className="inline-flex min-h-11 items-center gap-2 font-medium underline-offset-4 hover:underline">
            {content.linkLabel} <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * Horario por grupos de días con nombre completo: "Lunes a viernes",
 * "Sábado", "Domingo · Cerrado". Los días seguidos con el mismo horario
 * se juntan en una fila.
 */
function hoursRows(loc: LocationSummary, settings: SiteSettings) {
  const { weekdays, rangeSeparator, closed } = settings.labels;
  const order = [1, 2, 3, 4, 5, 6, 0] as const;
  const text = (d: (typeof order)[number]) =>
    [...loc.hours[d]]
      .sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
      .map((r) => `${r.start} ${rangeSeparator} ${r.end}`)
      .join(" · ");
  const rows: { days: string; hours: string }[] = [];
  for (let i = 0; i < order.length; ) {
    const start = order[i]!;
    const value = text(start);
    let j = i;
    while (j + 1 < order.length && text(order[j + 1]!) === value) j++;
    const end = order[j]!;
    rows.push({
      days: start === end ? weekdays[start] : `${weekdays[start]} ${rangeSeparator} ${weekdays[end].toLocaleLowerCase("es")}`,
      hours: value || closed,
    });
    i = j + 1;
  }
  return rows;
}

/**
 * Sedes: sobre un paso de tono, una tarjeta por sede con su foto, el
 * estado en vivo, la dirección, el horario completo y tres acciones.
 */
export function LocationsSection({
  content,
  locations,
  settings,
}: {
  content: HomeContent["locations"];
  locations: LocationSummary[];
  settings: SiteSettings;
}) {
  return (
    <section aria-labelledby="inicio-sedes" className="page-gutter bg-paper-2 py-(--section)">
      <div className="page-container">
        <h2 id="inicio-sedes" data-reveal className="max-w-[18ch] text-head leading-[1.05]">
          {content.title}
        </h2>
        <p data-reveal className="mt-5 max-w-[46ch] text-ink-soft md:text-[1.125rem]">
          {content.text}
        </p>

        <div className="mt-12 grid gap-6 md:mt-16 md:grid-cols-2 lg:gap-8">
          {locations.map((loc) => (
            <article key={loc.slug} data-reveal className="flex flex-col overflow-hidden rounded-[1.25rem] bg-paper">
              {loc.imagePath ? (
                <div className="photo-hover overflow-hidden">
                  <MediaImage
                    image={{ src: loc.imagePath, alt: `${settings.labels.locationsHeading} ${loc.name}` }}
                    ratio="16/10"
                    sizes="(min-width: 768px) 45vw, 100vw"
                  />
                </div>
              ) : null}
              <div className="flex flex-1 flex-col p-6 md:p-8">
                <h3 className="text-[1.75rem] leading-tight">
                  <Link href={`/sedes/${loc.slug}`} className="underline-offset-4 hover:underline">
                    {loc.name}
                  </Link>
                </h3>
                <OpenStatus hours={loc.hours} closures={loc.closures} timeZone={settings.timezone} labels={settings.labels} className="mt-2 text-small" />
                <address className="mt-5 flex gap-3 not-italic">
                  <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-soft" />
                  <span>
                    {loc.address}
                    <span className="block text-ink-soft">{loc.reference}</span>
                  </span>
                </address>
                <dl className="mt-6 space-y-2">
                  {hoursRows(loc, settings).map((r) => (
                    <div key={r.days} className="flex justify-between gap-6">
                      <dt className="text-ink-soft">{r.days}</dt>
                      <dd className="tabular text-right">{r.hours}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex flex-wrap gap-x-6 pt-6">
                  <Link
                    href={`/reservar?sede=${loc.slug}`}
                    className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
                  >
                    {settings.labels.book} <ArrowUpRight aria-hidden className="size-4" />
                  </Link>
                  <a
                    href={directionsHref(loc.lat, loc.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 underline-offset-[6px] hover:underline"
                  >
                    {settings.labels.directions} <ArrowUpRight aria-hidden className="size-4" />
                  </a>
                  <a href={telHref(loc.phone)} className="tabular inline-flex min-h-11 items-center underline-offset-[6px] hover:underline">
                    {loc.phoneDisplay}
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Preguntas frecuentes: título y enlace a la izquierda; a la derecha las
 * primeras preguntas en acordeón nativo (<details>: funciona sin
 * JavaScript y con teclado). El "+" gira a "×" al abrir.
 */
export function FaqSection({ content, faqs }: { content: HomeContent["faq"]; faqs: Faq[] }) {
  return (
    <section aria-labelledby="inicio-faq" className="page-gutter py-(--section)">
      <div className="page-container grid gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6">
          <h2 id="inicio-faq" data-reveal className="max-w-[20ch] text-head leading-[1.05]">
            {content.heading}
          </h2>
          <Link
            href="/preguntas-frecuentes"
            data-reveal
            className="mt-6 inline-flex min-h-11 items-center gap-2 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
          >
            {content.linkLabel} <ArrowUpRight aria-hidden className="size-4" />
          </Link>
        </div>
        <div data-reveal className="lg:col-span-6 lg:-mt-4">
          {faqs.slice(0, content.limit).map((f) => (
            <details key={f.id} className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 py-4 font-display text-[1.25rem] leading-snug transition-colors duration-(--dur-tap) hover:text-brand md:text-[1.375rem] [&::-webkit-details-marker]:hidden">
                {f.question}
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-paper-3 text-ink transition-[background-color,color,transform] duration-(--dur-in) ease-(--ease-out) group-open:rotate-45 group-open:bg-brand group-open:text-brand-ink"
                >
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="max-w-[60ch] pr-16 pb-5 text-ink-soft">{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Cierre: franja verde que continúa en el pie. Titular grande en dos
 * partes con una foto en píldora entre ellas, una línea y dos acciones.
 */
export function CtaSection({ content, settings }: { content: HomeContent["cta"]; settings: SiteSettings }) {
  return (
    <section aria-labelledby="inicio-cierre" data-field="brand" className="page-gutter bg-brand pt-(--section) text-brand-ink">
      <div className="page-container">
        <h2
          id="inicio-cierre"
          data-reveal
          className="max-w-[24ch] text-[clamp(2.125rem,1rem+4.6vw,5.75rem)] leading-[1.02] tracking-[-0.015em]"
        >
          {content.headingStart}{" "}
          <span aria-hidden className="relative mr-[0.2em] inline-block h-[0.78em] w-[1.9em] translate-y-[0.06em] overflow-hidden rounded-full align-baseline">
            <Image src={content.image.src} alt="" fill sizes="12rem" className="object-cover" />
          </span>
          {content.headingEnd}
        </h2>
        <p data-reveal className="mt-8 max-w-[44ch] text-brand-muted md:text-[1.125rem]">
          {content.text}
        </p>
        <div data-reveal className="mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg" variant="gold" className="gap-3 pr-2 pl-7">
            <Link href={content.primary.href}>
              {content.primary.label}
              <span aria-hidden className="grid size-10 place-items-center rounded-full bg-black/10">
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          </Button>
          <Button asChild size="lg" className="border border-brand-ink/35 bg-transparent px-7 text-brand-ink hover:bg-white/10">
            <a href={whatsappHref(settings.contact.whatsapp, settings.contact.whatsappMessage)}>{content.whatsappLabel}</a>
          </Button>
        </div>
      </div>
    </section>
  );
}
