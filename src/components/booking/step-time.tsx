"use client";

import { useEffect, useRef } from "react";
import { fill } from "@/lib/content/format";
import type { PublicDay } from "@/lib/booking/next-slot";
import { dayParts, partOfDay } from "./dates";
import type { BookingContent, PickedSlot } from "./types";

export type SlotsState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; days: PublicDay[]; canLoadMore: boolean; loadingMore: boolean };

/**
 * Paso 4: una tira de días (desliza en el teléfono) y, debajo, las horas
 * libres del día elegido agrupadas en mañana, tarde y noche.
 */
export function StepTime({
  calendar: c,
  stripLabel,
  locale,
  slots,
  day,
  onDay,
  picked,
  onPick,
  onMore,
  onRetry,
}: {
  calendar: BookingContent["calendar"];
  stripLabel: string;
  locale: string;
  slots: SlotsState;
  day: string | null;
  onDay: (d: string) => void;
  picked: PickedSlot | null;
  onPick: (s: PickedSlot) => void;
  onMore: () => void;
  onRetry: () => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);

  // Mantener visible el día elegido dentro de la tira
  useEffect(() => {
    const el = stripRef.current?.querySelector<HTMLElement>("[aria-pressed='true']");
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [day]);

  if (slots.status === "loading") {
    return (
      <div aria-busy="true">
        <p className="sr-only" role="status">
          {c.loading}
        </p>
        <div className="flex gap-2 overflow-hidden motion-safe:animate-pulse">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="h-20 w-16 shrink-0 rounded-[1rem] bg-paper-2" />
          ))}
        </div>
        <div className="mt-8 grid grid-cols-3 gap-2 motion-safe:animate-pulse sm:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-12 rounded-full bg-paper-2" />
          ))}
        </div>
      </div>
    );
  }

  if (slots.status === "error") {
    return (
      <div role="alert" className="rounded-[1.25rem] bg-paper-2 p-6">
        <p>{c.error}</p>
        <button type="button" onClick={onRetry} className="mt-3 inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-[6px]">
          {c.retry}
        </button>
      </div>
    );
  }

  const withSlots = slots.days.filter((d) => d.slots.length > 0);
  const current = slots.days.find((d) => d.date === day);
  const groups = (["morning", "afternoon", "evening"] as const)
    .map((part) => ({ part, items: (current?.slots ?? []).filter((s) => partOfDay(s.time) === part) }))
    .filter((g) => g.items.length > 0);

  return (
    <div>
      <div ref={stripRef} role="group" aria-label={stripLabel} className="-mx-(--gutter) flex snap-x gap-2 overflow-x-auto px-(--gutter) pb-2 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden">
        {slots.days.map((d, i) => {
          const p = dayParts(d.date, locale);
          const free = d.slots.length;
          const active = d.date === day;
          const newMonth = i === 0 || dayParts(slots.days[i - 1]!.date, locale).month !== p.month;
          return (
            <button
              key={d.date}
              type="button"
              disabled={free === 0}
              aria-pressed={active}
              aria-label={`${p.weekday} ${p.day} ${p.month}. ${free > 0 ? fill(c.slotsCount, { n: free }) : c.noSlotsDay}`}
              onClick={() => onDay(d.date)}
              className={`flex h-20 w-16 shrink-0 snap-start flex-col items-center justify-center rounded-[1rem] transition-[background-color,color,transform] duration-(--dur-tap) ease-(--ease-out) active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 ${
                active ? "bg-brand text-brand-ink" : "bg-paper-2 enabled:hover:bg-paper-3"
              }`}
            >
              <span className="text-[0.75rem] capitalize">{p.weekday}</span>
              <span className="font-display text-[1.5rem] leading-none">{p.day}</span>
              <span className={`text-[0.6875rem] capitalize ${newMonth ? "" : "invisible"}`}>{p.month}</span>
            </button>
          );
        })}
        {slots.canLoadMore ? (
          <button
            type="button"
            onClick={onMore}
            disabled={slots.loadingMore}
            className="flex h-20 shrink-0 items-center rounded-[1rem] px-5 text-small font-medium text-brand underline-offset-4 hover:underline disabled:opacity-50"
          >
            {c.moreDays}
          </button>
        ) : null}
      </div>

      {withSlots.length === 0 ? (
        <p className="mt-8 rounded-[1.25rem] bg-paper-2 p-6 text-ink-soft">{c.empty}</p>
      ) : (
        <div className="mt-8 space-y-6">
          {groups.map((g) => (
            <fieldset key={g.part}>
              <legend className="mb-3 text-small text-ink-soft">{c[g.part]}</legend>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                {g.items.map((s) => {
                  const active = picked?.start === s.start;
                  return (
                    <button
                      key={s.start}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onPick({ start: s.start, time: s.time, date: current!.date })}
                      className={`tabular h-12 rounded-full text-[1rem] transition-[background-color,color,transform] duration-(--dur-tap) ease-(--ease-out) active:scale-95 ${
                        active ? "bg-brand font-medium text-brand-ink" : "bg-paper-2 hover:bg-paper-3"
                      }`}
                    >
                      {s.time}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
