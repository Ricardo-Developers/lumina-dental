import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react";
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

function compactHours(loc: LocationSummary, settings: SiteSettings) {
  const { weekdaysShort, rangeSeparator } = settings.labels;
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
    if (value) {
      const end = order[j]!;
      rows.push({ days: start === end ? weekdaysShort[start] : `${weekdaysShort[start]} ${rangeSeparator} ${weekdaysShort[end]}`, hours: value });
    }
    i = j + 1;
  }
  return rows;
}

/**
 * Sedes: "Visit card on a photograph". La foto del lugar y, encima, una
 * tarjeta de visita sólida por sede con estado en vivo y botón de reserva.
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
    <section aria-labelledby="inicio-sedes" className="relative">
      <div className="page-gutter pt-(--section) pb-10 md:pb-14">
        <h2 id="inicio-sedes" data-reveal className="page-container text-head leading-[1.05]">
          {content.title}
        </h2>
      </div>
      <div className="relative">
      <div className="relative h-[70svh] overflow-hidden md:h-[100svh] md:min-h-[44rem]">
        <MediaImage image={content.image} fill sizes="100vw" />
      </div>
      <div className="page-gutter relative -mt-20 md:absolute md:inset-x-0 md:top-15 md:mt-0">
        <div className="page-container flex flex-col gap-4 md:flex-row md:justify-end">
          {locations.map((loc) => (
            <article key={loc.slug} data-reveal className="flex w-full flex-col rounded-md bg-paper p-6 md:w-[22rem] md:p-8">
              <h3 className="text-sub leading-none">
                <Link href={`/sedes/${loc.slug}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                  {loc.name}
                </Link>
              </h3>
              <OpenStatus hours={loc.hours} closures={loc.closures} timeZone={settings.timezone} labels={settings.labels} className="mt-3 text-small" />
              <address className="mt-4 not-italic">
                {loc.address}
                <span className="block text-ink-soft">{loc.reference}</span>
              </address>
              <dl className="mt-5 space-y-1.5 text-small">
                {compactHours(loc, settings).map((r) => (
                  <div key={r.days} className="flex justify-between gap-4">
                    <dt className="text-ink-soft">{r.days}</dt>
                    <dd className="tabular text-right">{r.hours}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap gap-x-5">
                <a href={telHref(loc.phone)} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                  {loc.phoneDisplay}
                </a>
                <a
                  href={directionsHref(loc.lat, loc.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline"
                >
                  {settings.labels.directions} <ArrowUpRight aria-hidden className="size-4" />
                </a>
              </div>
              <Button asChild className="mt-6 h-13 w-full">
                <Link href={`/reservar?sede=${loc.slug}`}>{settings.labels.book}</Link>
              </Button>
            </article>
          ))}
        </div>
      </div>
      </div>
    </section>
  );
}

/**
 * Preguntas: "Questions beside a tall photograph", en campo verde.
 * Datos prácticos, cinco preguntas en acordeón nativo (<details>, funciona
 * sin JavaScript y con teclado) y una foto alta que sangra por arriba.
 */
export function FaqSection({ content, faqs, settings }: { content: HomeContent["faq"]; faqs: Faq[]; settings: SiteSettings }) {
  return (
    <section aria-labelledby="inicio-faq" data-field="brand" className="bg-brand text-brand-ink">
      <div className="page-gutter"><div className="page-container grid grid-cols-12 gap-x-4 gap-y-12 pb-(--section) md:pt-0">
        <div className="relative col-span-12 pt-(--section) md:col-span-6 md:col-start-7 md:row-start-1 md:mb-20">
          <div data-reveal="image">
            <MediaImage image={content.tallImage} ratio="3/4" sizes="(min-width: 768px) 50vw, 100vw" />
          </div>
          <div className="absolute -bottom-10 -left-10 hidden w-1/3 md:block">
            <MediaImage image={content.squareImage} ratio="1/1" sizes="16vw" />
          </div>
        </div>
        <div data-reveal className="col-span-12 md:col-span-5 md:row-start-1 md:pt-(--section)">
          <h2 id="inicio-faq" className="text-head leading-[1.05]">
            {content.heading}
          </h2>
          <ul className="mt-6 space-y-2 text-body">
            {content.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <div className="mt-10 space-y-2">
            {faqs.slice(0, content.limit).map((f) => (
              <details key={f.id} className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-2 text-body font-medium marker:hidden [&::-webkit-details-marker]:hidden">
                  {f.question}
                  <ChevronDown aria-hidden className="size-5 shrink-0 transition-transform duration-(--dur-in) group-open:rotate-180" />
                </summary>
                <p className="pb-4 text-brand-muted">{f.answer}</p>
              </details>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button asChild variant="gold">
              <a href={whatsappHref(settings.contact.whatsapp, settings.contact.whatsappMessage)}>{settings.labels.whatsapp}</a>
            </Button>
            <Link href="/preguntas-frecuentes" className="inline-flex min-h-11 items-center gap-2 font-medium underline-offset-4 hover:underline">
              {content.linkLabel} <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </div>
      </div></div>
    </section>
  );
}

/**
 * Cierre: "Last photograph, text beside". Foto final a todo lo ancho; el
 * texto se queda en la mitad derecha y nunca cruza el centro. En teléfono
 * el texto pasa debajo, sobre el verde del pie.
 */
export function CtaSection({ content, settings }: { content: HomeContent["cta"]; settings: SiteSettings }) {
  return (
    <section aria-labelledby="inicio-cierre" className="relative">
      <div className="relative h-[70svh] overflow-hidden md:h-[90svh]">
        <MediaImage image={content.image} fill sizes="100vw" />
        <div aria-hidden className="absolute inset-y-0 right-0 hidden w-[85%] bg-linear-to-l from-paper/95 from-45% via-paper/55 via-75% to-transparent md:block" /* taste-skill-ignore: velo neutro bajo texto sobre foto */ />
      </div>
      <div
        data-field="brand"
        data-reveal
        className="page-gutter bg-brand py-12 text-brand-ink md:absolute md:inset-y-0 md:right-0 md:flex md:w-[62%] md:flex-col lg:w-1/2 md:justify-end md:bg-transparent md:pb-[12svh] md:text-ink"
      >
        <h2 id="inicio-cierre" className="max-w-[18ch] text-head leading-[1.05]">
          {content.heading}
        </h2>
        <p className="mt-5 max-w-[40ch]">{content.text}</p>
        <div className="mt-8">
          <Button asChild size="lg" variant="gold" className="md:hidden">
            <Link href="/reservar">{settings.labels.book}</Link>
          </Button>
          <Button asChild size="lg" className="hidden md:inline-flex">
            <Link href="/reservar">{settings.labels.book}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
