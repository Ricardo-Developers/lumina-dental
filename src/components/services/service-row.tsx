import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import { MediaImage } from "@/components/site/media-image";
import { formatDuration, formatPrice } from "@/lib/content/format";
import type { ServiceSummary, SiteSettings } from "@/lib/content/types";

export type ServiceUnits = { durationUnit: string; hoursUnit: string; fromLabel: string };

/** Duración con reloj y precio "desde" de un tratamiento. */
export function ServiceFacts({ service, units, settings }: { service: Pick<ServiceSummary, "durationMinutes" | "priceFrom">; units: ServiceUnits; settings: SiteSettings }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-ink-soft">
      <span className="inline-flex items-center gap-1.5">
        <Clock aria-hidden className="size-4" />
        {formatDuration(service.durationMinutes, units)}
      </span>
      {service.priceFrom !== null ? (
        <span className="font-medium text-ink">
          {units.fromLabel} {formatPrice(service.priceFrom, settings)}
        </span>
      ) : null}
    </p>
  );
}

/**
 * Fila de un tratamiento: foto pequeña, nombre en serifa, resumen, duración y
 * precio. Toda la fila es el enlace; al pasar el cursor la fila toma un tono.
 */
export function ServiceRow({
  service,
  image,
  units,
  settings,
}: {
  service: ServiceSummary;
  image: string | null;
  units: ServiceUnits;
  settings: SiteSettings;
}) {
  return (
    <Link
      href={`/servicios/${service.slug}`}
      className="group -mx-3 grid grid-cols-[5.5rem_1fr_auto] items-center gap-4 rounded-[1.25rem] p-3 transition-colors duration-(--dur-tap) hover:bg-paper-2 sm:grid-cols-[8rem_1fr_auto] sm:gap-6"
    >
      <div className="overflow-hidden rounded-[0.875rem] bg-paper-3">
        {image ? (
          <MediaImage image={{ src: image, alt: "" }} ratio="4/3" sizes="8rem" className="transition-transform duration-(--dur-section) ease-(--ease-out) group-hover:scale-[1.04]" />
        ) : (
          <div className="aspect-[4/3]" />
        )}
      </div>
      <div className="min-w-0">
        <h3 className="text-[1.375rem] leading-tight md:text-[1.625rem]">{service.name}</h3>
        <p className="mt-1 hidden max-w-[52ch] text-ink-soft sm:block">{service.summary}</p>
        <div className="mt-2">
          <ServiceFacts service={service} units={units} settings={settings} />
        </div>
      </div>
      <span
        aria-hidden
        className="grid size-11 place-items-center rounded-full bg-paper-3 transition-colors duration-(--dur-tap) group-hover:bg-brand group-hover:text-brand-ink"
      >
        <ArrowUpRight className="size-4" />
      </span>
    </Link>
  );
}
