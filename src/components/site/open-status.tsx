"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { fill } from "@/lib/content/format";
import { getOpeningStatus } from "@/lib/time/opening";
import type { Closure, UiLabels, WeeklyHours } from "@/lib/content/types";

// Un "reloj" compartido que avisa cada 30 s; el valor es el minuto actual.
function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(id);
}
const getMinute = () => Math.floor(Date.now() / 60_000);
const getServerMinute = () => null;

type Props = {
  hours: WeeklyHours;
  closures: Closure[];
  timeZone: string;
  labels: Pick<UiLabels, "openNow" | "closedNow" | "closesAt" | "opensAt" | "opensDayAt" | "closedToday" | "weekdaysShort">;
  /** "onBrand" cuando va sobre el campo verde (punto dorado). */
  tone?: "default" | "onBrand";
  className?: string;
};

/**
 * "Abierto ahora · cierra a las 20:00" según la hora de la clínica.
 * En el servidor no se pinta (no conoce la hora del visitante en el momento
 * de verlo); en el navegador aparece al instante y se refresca solo.
 */
export function OpenStatus({ hours, closures, timeZone, labels, tone = "default", className }: Props) {
  const minute = useSyncExternalStore(subscribe, getMinute, getServerMinute);

  if (minute === null) {
    // Reserva la altura de una línea para que nada salte al aparecer.
    return <span className={cn("inline-block min-h-[1lh]", className)} aria-hidden />;
  }

  const status = getOpeningStatus(hours, closures, timeZone, new Date(minute * 60_000));
  const open = status.state === "open";

  let detail = "";
  if (status.state === "open") detail = fill(labels.closesAt, { time: status.closesAt });
  else if (status.state === "closed" && status.opensToday) detail = fill(labels.opensAt, { time: status.opensAt });
  else if (status.state === "closed")
    detail = fill(labels.opensDayAt, { day: labels.weekdaysShort[status.opensWeekday], time: status.opensAt });

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        aria-hidden
        className={cn(
          "size-2 shrink-0 rounded-full",
          open
            ? tone === "onBrand"
              ? "bg-gold"
              : "bg-brand"
            : tone === "onBrand"
              ? "border border-brand-muted"
              : "border border-ink-soft",
        )}
      />
      <span>
        <span className="font-medium">{open ? labels.openNow : labels.closedNow}</span>
        {detail ? <span> · {detail}</span> : null}
      </span>
    </span>
  );
}
