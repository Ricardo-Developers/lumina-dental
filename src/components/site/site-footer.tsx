import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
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
 * Pie: sobre el campo verde, un panel claro redondeado con la despedida,
 * el botón de reserva, el contacto en filas grandes y las sedes con su
 * estado en vivo; debajo, enlaces y el nombre de la clínica a todo lo ancho.
 */
export function SiteFooter({ shell, year }: { shell: SiteShell; year: number }) {
  const { settings, locations, services } = shell;
  const { labels, contact, footer } = settings;
  const contactRows = [
    { label: footer.contactLabels.phone, value: contact.phoneDisplay, href: telHref(contact.phone), external: false },
    { label: footer.contactLabels.whatsapp, value: contact.whatsappDisplay, href: whatsappHref(contact.whatsapp, contact.whatsappMessage), external: true },
    { label: footer.contactLabels.email, value: contact.email, href: `mailto:${contact.email}`, external: false },
  ];

  return (
    <footer data-field="brand" className="bg-brand pt-20 text-brand-ink lg:pt-28">
      <div className="page-gutter">
        {/* Panel claro de esquinas redondeadas (la misma hoja que sube sobre la portada) */}
        <div className="mx-auto max-w-[88rem] rounded-[2rem] bg-paper px-6 py-12 text-ink sm:px-10 lg:px-16 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <p className="font-display text-head leading-[1.05]">{footer.signoff}</p>
              <p className="mt-5 max-w-[40ch] text-ink-soft">{footer.message}</p>
              <Button asChild size="lg" className="mt-8 gap-3 pr-2 pl-7">
                <Link href="/reservar">
                  {labels.book}
                  <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white/15">
                    <ArrowUpRight className="size-4" />
                  </span>
                </Link>
              </Button>
            </div>

            {/* Contacto: filas grandes que se tocan enteras */}
            <ul className="lg:col-span-6 lg:col-start-7">
              {contactRows.map((row) => (
                <li key={row.label}>
                  <a
                    href={row.href}
                    {...(row.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="group -mx-4 flex items-center justify-between gap-6 rounded-[1.25rem] px-4 py-4 transition-colors duration-(--dur-tap) hover:bg-paper-2"
                  >
                    <span className="min-w-0">
                      <span className="block text-small text-ink-soft">{row.label}</span>
                      <span className="mt-0.5 block font-display text-[clamp(1.375rem,1.1rem+1vw,2rem)] leading-tight [overflow-wrap:anywhere]">
                        {row.value}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className="grid size-11 shrink-0 place-items-center rounded-full bg-paper-3 transition-colors duration-(--dur-tap) group-hover:bg-brand group-hover:text-brand-ink"
                    >
                      <ArrowUpRight className="size-4" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Sedes: un bloque de tono por sede, cabecera alineada y horario en una línea por grupo de días */}
          <div className="mt-14 grid gap-4 md:grid-cols-2 lg:mt-20 lg:gap-6">
            {locations.map((loc) => (
              <section key={loc.slug} aria-labelledby={`sede-${loc.slug}`} className="flex flex-col rounded-[1.25rem] bg-paper-2 p-6 lg:p-8">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 id={`sede-${loc.slug}`} className="text-[1.75rem] leading-tight">
                    <Link href={`/sedes/${loc.slug}`} className="underline-offset-4 hover:underline">
                      {loc.name}
                    </Link>
                  </h2>
                  <OpenStatus hours={loc.hours} closures={loc.closures} timeZone={settings.timezone} labels={labels} className="text-small" />
                </div>
                <address className="mt-4 not-italic">
                  {loc.address}
                  <span className="block text-ink-soft">{loc.reference}</span>
                </address>
                <dl className="mt-5 space-y-1.5 text-small">
                  {hoursRows(loc, labels).map((r) => (
                    <div key={r.days} className="flex justify-between gap-4">
                      <dt className="text-ink-soft">{r.days}</dt>
                      <dd className="tabular text-right">{r.hours.join(" · ")}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex flex-wrap gap-x-6 pt-4">
                  <a href={telHref(loc.phone)} className="tabular inline-flex min-h-11 items-center underline-offset-[6px] hover:underline">
                    {loc.phoneDisplay}
                  </a>
                  <a
                    href={directionsHref(loc.lat, loc.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
                  >
                    {labels.directions} <ArrowUpRight aria-hidden className="size-4" />
                  </a>
                </div>
              </section>
            ))}
          </div>
        </div>

        {/* Servicios y legales sobre el verde */}
        <div className="mx-auto grid max-w-[88rem] gap-10 py-14 lg:grid-cols-12 lg:py-20">
          <nav aria-labelledby="pie-servicios" className="lg:col-span-8">
            <h2 id="pie-servicios" className="font-sans text-small tracking-normal text-brand-muted">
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
            <h2 id="pie-legal" className="font-sans text-small tracking-normal text-brand-muted">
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
        {/* Tamaño según la cantidad de letras: cualquier nombre llena el ancho (≈0.55 em por letra en Newsreader) */}
        <p
          aria-hidden
          style={{ "--chars": Math.max(settings.shortName.length, 4) } as React.CSSProperties}
          className="-ml-[0.04em] font-display text-[calc((100vw-2*var(--gutter))/(var(--chars)*0.55))] leading-[0.78] tracking-[-0.03em] whitespace-nowrap"
        >
          {settings.shortName}
        </p>
        <p className="mt-6 text-small text-brand-muted">{fill(footer.imprint, { year })}</p>
      </div>
    </footer>
  );
}
