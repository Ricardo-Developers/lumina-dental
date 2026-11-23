"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";
import { addDays, toLocal } from "@/lib/time/opening";
import type { NextSlot } from "@/lib/booking/next-slot";
import type { UiLabels } from "@/lib/content/types";

function subscribe(cb: () => void) {
  const id = window.setInterval(cb, 60_000);
  return () => window.clearInterval(id);
}
const getDay = () => Math.floor(Date.now() / 60_000);
const getServerDay = () => null;

type Props = {
  slot: NextSlot | null;
  serviceSlug: string;
  timeZone: string;
  labels: Pick<UiLabels, "nextSlot" | "nextSlotNone" | "today" | "tomorrow" | "weekdaysLong">;
};

/**
 * "Próxima hora libre · hoy 16:30 · San Isidro", con enlace que abre el
 * asistente de reserva con esa hora ya elegida. El día relativo (hoy,
 * mañana, jueves) se calcula en el navegador con la hora de la clínica.
 */
export function NextSlotLine({ slot, serviceSlug, timeZone, labels }: Props) {
  const minute = useSyncExternalStore(subscribe, getDay, getServerDay);

  if (!slot) {
    return (
      <Link href="/reservar" className="inline-flex min-h-11 items-center gap-1.5 font-medium underline-offset-4 hover:underline">
        {labels.nextSlotNone} <ArrowRight aria-hidden className="size-4" />
      </Link>
    );
  }

  let day = "";
  if (minute !== null) {
    const today = toLocal(new Date(minute * 60_000), timeZone).date;
    if (slot.date === today) day = labels.today;
    else if (slot.date === addDays(today, 1)) day = labels.tomorrow;
    else day = labels.weekdaysLong[new Date(`${slot.date}T12:00:00Z`).getUTCDay()] ?? "";
  }

  const href = `/reservar?servicio=${encodeURIComponent(serviceSlug)}&sede=${encodeURIComponent(slot.locationSlug)}&hora=${encodeURIComponent(slot.start)}`;

  return (
    <Link href={href} className="group inline-flex min-h-11 items-center gap-3 underline-offset-4">
      <span className="leading-snug">
        <span className="text-ink-soft">
          <span aria-hidden className="mr-2 inline-block size-2 rounded-full bg-brand align-middle" />
          {labels.nextSlot}{" "}
        </span>
        <span className="whitespace-nowrap font-medium group-hover:underline">
          {day ? `${day} ` : ""}
          <span className="tabular">{slot.time}</span> · {slot.locationName}
        </span>
      </span>
      <ArrowRight aria-hidden className="size-4 shrink-0 transition-transform duration-(--dur-tap) group-hover:translate-x-0.5" />
    </Link>
  );
}
