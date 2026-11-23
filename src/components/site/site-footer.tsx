import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { directionsHref, fill, telHref, whatsappHref } from "@/lib/content/format";
import { toMinutes } from "@/lib/time/opening";
import type { LocationSummary, SiteShell, UiLabels, Weekday } from "@/lib/content/types";
import { OpenStatus } from "./open-status";

/** Agrupa días consecutivos con el mismo horario: "lun a vie" → ["09:00 a 13:00", "15:00 a 20:00"]. */
function hoursRows(loc: LocationSummary, labels: Pick<UiLabels, "weekdaysShort" | "rangeSeparator">) {
  const order: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
  const sep = ` ${labels.rangeSeparator} `;
  const ranges = (d: Weekday) =>
    loc.hours[d]
      .slice()
      .sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
      .map((r) => `${r.start}${sep}${r.end}`);
  const rows: { days: string; hours: string[] }[] = [];
  let i = 0;
  while (i < order.length) {
    const start = order[i]!;
    const value = ranges(start);
    let j = i;
    while (j + 1 < order.length && ranges(order[j + 1]!).join() === value.join()) j++;
    if (value.length > 0) {
      const end = order[j]!;
      const days = labels.weekdaysShort;
      rows.push({ days: start === end ? days[start] : `${days[start]}${sep}${days[end]}`, hours: value });
    }
    i = j + 1;
  }
  return rows;
}

/**
 * Pie: "el reverso de la tarjeta". Un panel claro con borde festoneado sobre
 * el campo verde, con despedida, contactos y sedes con su estado en vivo;
 * debajo, el nombre de la clínica a todo lo ancho.
 */
export function SiteFooter({ shell, year }: { shell: SiteShell; year: number }) {
  const { settings, locations, services } = shell;
  const { labels, contact, footer } = settings;

  return (
    <footer data-field="brand" className="bg-brand pt-20 text-brand-ink lg:pt-28">
      <div className="page-gutter">
        {/* Tarjeta con festón superior (máscara CSS, sin imágenes) */}
        <div className="footer-card mx-auto max-w-[88rem] bg-paper text-ink">
          <div className="grid gap-12 px-6 pt-14 pb-10 sm:px-10 lg:grid-cols-12 lg:gap-8 lg:px-14 lg:pt-20 lg:pb-14">
            <div className="lg:col-span-5">
              <p className="font-display text-[2rem] leading-none tracking-[-0.03em] lg:text-[2.75rem]">{footer.signoff}</p>
              <p className="mt-5 max-w-[42ch]">{footer.message}</p>
              <ul className="mt-8 space-y-1 text-[1.0625rem]">
                <li>
                  <a href={telHref(contact.phone)} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                    {contact.phoneDisplay}
                  </a>
                </li>
                <li>
                  <a
                    href={whatsappHref(contact.whatsapp, contact.whatsappMessage)}
                    className="inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline"
                  >
                    {labels.whatsapp} <ArrowUpRight aria-hidden className="size-4" />
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${contact.email}`}
                    className="inline-flex min-h-11 items-center break-all underline-offset-4 hover:underline"
                  >
                    {contact.email}
                  </a>
                </li>
              </ul>
            </div>

            <div className="grid gap-10 sm:grid-cols-2 lg:col-span-7">
              {locations.map((loc) => (
                <section key={loc.slug} aria-labelledby={`sede-${loc.slug}`}>
                  <h2 id={`sede-${loc.slug}`} className="font-display text-[1.5rem] tracking-[-0.02em]">
                    <Link href={`/sedes/${loc.slug}`} className="underline-offset-4 hover:underline">
                      {loc.name}
                    </Link>
                  </h2>
                  <OpenStatus
                    hours={loc.hours}
                    closures={loc.closures}
                    timeZone={settings.timezone}
                    labels={labels}
                    className="mt-2 text-small"
                  />
                  <address className="mt-4 not-italic">
                    {loc.address}
                    <br />
                    <span className="text-ink-soft">{loc.reference}</span>
                  </address>
                  <dl className="mt-4 space-y-1 text-small">
                    {hoursRows(loc, labels).map((r) => (
                      <div key={r.days} className="flex justify-between gap-4">
                        <dt className="whitespace-nowrap text-ink-soft">{r.days}</dt>
                        <dd className="tabular text-right">
                          {r.hours.map((h) => (
                            <span key={h} className="block whitespace-nowrap">
                              {h}
                            </span>
                          ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-x-5">
                    <a href={telHref(loc.phone)} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                      {loc.phoneDisplay}
                    </a>
                    <a
                      href={directionsHref(loc.lat, loc.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 font-medium underline-offset-4 hover:underline"
                    >
                      {labels.directions} <ArrowUpRight aria-hidden className="size-4" />
                    </a>
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>

        {/* Servicios y legales sobre el verde */}
        <div className="mx-auto grid max-w-[88rem] gap-10 py-14 lg:grid-cols-12 lg:py-20">
          <nav aria-labelledby="pie-servicios" className="lg:col-span-8">
            <h2 id="pie-servicios" className="text-small text-brand-muted">
              {labels.servicesHeading}
            </h2>
            <ul className="mt-3 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link href={`/servicios/${s.slug}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-labelledby="pie-legal" className="lg:col-span-4">
            <h2 id="pie-legal" className="text-small text-brand-muted">
              {labels.legalHeading}
            </h2>
            <ul className="mt-3">
              {footer.legalLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
              {settings.social.map((s) => (
                <li key={s.network}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline"
                  >
                    {s.label} <ArrowUpRight aria-hidden className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      {/* El nombre vuelve a todo lo ancho, como cierre */}
      <div className="page-gutter overflow-hidden pb-[calc(var(--mobile-bar)+env(safe-area-inset-bottom)+1.5rem)] md:pb-8">
        {/* Tamaño según la cantidad de letras: cualquier nombre llena el ancho (≈0.48 em por letra en Clash Grotesk) */}
        <p
          aria-hidden
          style={{ "--chars": Math.max(settings.shortName.length, 4) } as React.CSSProperties}
          className="-ml-[0.04em] font-display text-[calc((100vw-2*var(--gutter))/(var(--chars)*0.48))] leading-[0.78] tracking-[-0.055em] whitespace-nowrap"
        >
          {settings.shortName}
        </p>
        <p className="mt-6 text-small text-brand-muted">{fill(footer.imprint, { year })}</p>
      </div>
    </footer>
  );
}
