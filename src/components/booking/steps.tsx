"use client";

import Image from "next/image";
import { Clock, MapPin, Users } from "lucide-react";
import { OpenStatus } from "@/components/site/open-status";
import { formatDuration, formatPrice } from "@/lib/content/format";
import type { BookableDentist } from "@/lib/booking/catalog";
import { OptionCard } from "./option-card";
import type { WizardData } from "./types";

/** Paso 1: tratamiento, agrupado por categoría. */
export function StepService({ data, value, onChange }: { data: WizardData; value: string | null; onChange: (v: string) => void }) {
  const groups = data.categories
    .map((c) => ({ ...c, items: data.services.filter((s) => s.categorySlug === c.slug) }))
    .filter((g) => g.items.length > 0);
  return (
    <div className="space-y-8">
      {groups.map((g) => (
        <fieldset key={g.slug}>
          <legend className="mb-3 text-small text-ink-soft">{g.name}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {g.items.map((s) => (
              <OptionCard key={s.slug} name="servicio" value={s.slug} checked={value === s.slug} onChange={onChange}>
                <span className="block font-display text-[1.25rem] leading-tight">{s.name}</span>
                <span className="mt-1 block text-small leading-relaxed text-ink-soft">{s.summary}</span>
                <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock aria-hidden className="size-4" />
                    {formatDuration(s.durationMinutes, data.units)}
                  </span>
                  {s.priceFrom !== null ? (
                    <span className="font-medium text-ink">
                      {data.units.fromLabel} {formatPrice(s.priceFrom, data.settings)}
                    </span>
                  ) : null}
                </span>
              </OptionCard>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/** Paso 2: sede, con foto, dirección y estado en vivo. */
export function StepLocation({ data, value, onChange }: { data: WizardData; value: string | null; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {data.locations.map((loc) => (
        <OptionCard key={loc.slug} name="sede" value={loc.slug} checked={value === loc.slug} onChange={onChange} className="flex-col">
          {loc.imagePath ? (
            <span className="relative mb-4 block aspect-[16/9] overflow-hidden rounded-[0.875rem] bg-paper-3">
              <Image src={loc.imagePath} alt="" fill sizes="(min-width: 768px) 25vw, 90vw" className="object-cover" />
            </span>
          ) : null}
          <span className="block font-display text-[1.5rem] leading-tight">{loc.name}</span>
          <OpenStatus hours={loc.hours} closures={loc.closures} timeZone={data.settings.timezone} labels={data.settings.labels} className="mt-1 text-small" />
          <span className="mt-3 flex gap-2 text-small text-ink-soft">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              {loc.address}
              <span className="block">{loc.reference}</span>
            </span>
          </span>
        </OptionCard>
      ))}
    </div>
  );
}

/** Paso 3: especialista. "Cualquiera disponible" va primero y es la opción por defecto. */
export function StepDentist({
  data,
  options,
  value,
  onChange,
}: {
  data: WizardData;
  options: BookableDentist[];
  value: string;
  onChange: (v: string) => void;
}) {
  if (options.length === 0) {
    return <p className="rounded-[1.25rem] bg-paper-2 p-6 text-ink-soft">{data.content.noDentists}</p>;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <OptionCard name="dentista" value="any" checked={value === "any"} onChange={onChange} className="sm:col-span-2">
        <span className="flex items-center gap-4">
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-(--tint-1) text-brand">
            <Users className="size-6" />
          </span>
          <span>
            <span className="block font-display text-[1.25rem] leading-tight">{data.content.anyDentist.title}</span>
            <span className="mt-1 block text-small text-ink-soft">{data.content.anyDentist.text}</span>
          </span>
        </span>
      </OptionCard>
      {options.map((d) => (
        <OptionCard key={d.slug} name="dentista" value={d.slug} checked={value === d.slug} onChange={onChange}>
          <span className="flex items-center gap-4">
            <span className="relative block size-14 shrink-0 overflow-hidden rounded-full bg-(--tint-1)">
              {d.photoPath ? (
                <Image src={d.photoPath} alt="" fill sizes="56px" className="object-cover object-[50%_15%] mix-blend-multiply" />
              ) : null}
            </span>
            <span>
              <span className="block font-display text-[1.25rem] leading-tight">
                {d.title} {d.name}
              </span>
              <span className="mt-1 block text-small text-brand">{d.specialty}</span>
            </span>
          </span>
        </OptionCard>
      ))}
    </div>
  );
}
