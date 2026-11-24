"use client";

import { formatDuration, formatPrice, whatsappHref } from "@/lib/content/format";
import { fill } from "@/lib/content/format";
import type { BookableDentist, BookableService } from "@/lib/booking/catalog";
import { longDay } from "./dates";
import type { PickedSlot, StepKey, WizardData } from "./types";

/** Resumen "Tu cita": lo elegido hasta ahora, con "Cambiar" para volver a ese paso. */
export function Summary({
  data,
  service,
  locationName,
  dentist,
  slot,
  step,
  onGo,
}: {
  data: WizardData;
  service: BookableService | null;
  locationName: string | null;
  dentist: BookableDentist | "any" | null;
  slot: PickedSlot | null;
  step: number;
  onGo: (key: StepKey) => void;
}) {
  const s = data.content.summary;
  const rows: { key: StepKey; label: string; value: string | null; index: number }[] = [
    { key: "service", label: s.service, value: service?.name ?? null, index: 0 },
    { key: "location", label: s.location, value: locationName, index: 1 },
    {
      key: "dentist",
      label: s.dentist,
      value: dentist === "any" ? data.content.anyDentist.title : dentist ? `${dentist.title} ${dentist.name}` : null,
      index: 2,
    },
    {
      key: "time",
      label: s.time,
      value: slot ? fill(data.content.calendar.selectedTime, { day: longDay(slot.date, data.settings.locale), time: slot.time }) : null,
      index: 3,
    },
  ];

  return (
    <div className="rounded-[1.5rem] bg-paper-2 p-6 md:p-8">
      <h2 className="text-[1.625rem] leading-tight">{s.heading}</h2>
      {!service ? (
        <p className="mt-3 text-small text-ink-soft">{s.empty}</p>
      ) : (
        <dl className="mt-5 space-y-4">
          {rows
            .filter((r) => r.value)
            .map((r) => (
              <div key={r.key} className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <dt className="text-small text-ink-soft">{r.label}</dt>
                  <dd className="mt-0.5 font-medium first-letter:uppercase">{r.value}</dd>
                </div>
                {r.index < step ? (
                  <button
                    type="button"
                    onClick={() => onGo(r.key)}
                    className="inline-flex min-h-11 shrink-0 items-center text-small font-medium text-brand underline-offset-4 hover:underline"
                  >
                    {data.content.change}
                    <span className="sr-only"> {r.label}</span>
                  </button>
                ) : null}
              </div>
            ))}
          <div className="flex gap-8 pt-2 text-small">
            <div>
              <dt className="text-ink-soft">{s.duration}</dt>
              <dd className="mt-0.5 font-medium">{formatDuration(service.durationMinutes, data.units)}</dd>
            </div>
            {service.priceFrom !== null ? (
              <div>
                <dt className="text-ink-soft">{s.price}</dt>
                <dd className="tabular mt-0.5 font-medium">{formatPrice(service.priceFrom, data.settings)}</dd>
              </div>
            ) : null}
          </div>
        </dl>
      )}
      <div className="mt-8 rounded-[1rem] bg-paper p-5">
        <p className="font-medium">{data.content.help.heading}</p>
        <p className="mt-1 text-small text-ink-soft">{data.content.help.text}</p>
        <a
          href={whatsappHref(data.settings.contact.whatsapp, data.settings.contact.whatsappMessage)}
          className="mt-2 inline-flex min-h-11 items-center text-small font-medium text-brand underline underline-offset-4"
        >
          {data.settings.labels.whatsapp}
        </a>
      </div>
    </div>
  );
}
