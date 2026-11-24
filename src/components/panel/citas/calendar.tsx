"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { zonedToUtc } from "@/lib/booking/zoned-time";
import { fill } from "@/lib/content/format";
import { P } from "@/lib/panel/strings";
import { moveAppointment } from "@/app/(panel)/panel/(app)/citas/actions";

export type CalColumn = { key: string; label: string; sub?: string; date: string; dentistId?: string };
export type CalItem = {
  id: string;
  column: string;
  start: number; // minutos del día (hora local)
  end: number;
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
  patient: string;
  service: string;
  extra: string; // especialista (semana) o sede (día)
};

const PX = 1.6; // píxeles por minuto (15 min = 24 px)
const STEP = 15;
const TONE: Record<CalItem["status"], string> = {
  pending: "bg-[color-mix(in_oklab,var(--gold),var(--paper)_45%)] text-ink",
  confirmed: "bg-(--tint-1) text-ink shadow-[inset_3px_0_0_var(--brand)]",
  completed: "bg-paper-3 text-ink-soft",
  cancelled: "bg-paper-2 text-ink-soft line-through",
  no_show: "bg-paper-3 text-ink-soft",
};

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

type Drag = { id: string; x0: number; y0: number; dx: number; dy: number; moved: boolean; colWidth: number; colIndex: number };

/**
 * Agenda de día (una columna por especialista) o de semana (una por día).
 * Arrastrar mueve la cita en pasos de 15 minutos; soltar la guarda. Un toque
 * corto la abre. La base impide cruces: si el espacio está ocupado, vuelve.
 */
export function AgendaCalendar({
  columns,
  items,
  startMinute,
  endMinute,
  timezone,
  canDrag,
}: {
  columns: CalColumn[];
  items: CalItem[];
  startMinute: number;
  endMinute: number;
  timezone: string;
  canDrag: boolean;
}) {
  const router = useRouter();
  const [local, setLocal] = useState(items);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [, start] = useTransition();
  const gridRef = useRef<HTMLDivElement>(null);
  const [synced, setSynced] = useState(items);

  // Si el servidor trae citas nuevas (en vivo), se reemplazan las locales
  if (synced !== items) {
    setSynced(items);
    setLocal(items);
  }

  const height = (endMinute - startMinute) * PX;
  const hours: number[] = [];
  for (let m = Math.ceil(startMinute / 60) * 60; m <= endMinute; m += 60) hours.push(m);

  const onPointerDown = (e: React.PointerEvent, item: CalItem) => {
    if (!canDrag || item.status === "cancelled" || item.status === "completed") return;
    const col = gridRef.current?.querySelector<HTMLElement>("[data-col]");
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ id: item.id, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, moved: false, colWidth: col?.offsetWidth ?? 160, colIndex: columns.findIndex((c) => c.key === item.column) });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    setDrag({ ...drag, dx, dy, moved: drag.moved || Math.hypot(dx, dy) > 5 });
  };

  const onPointerUp = (item: CalItem) => {
    if (!drag || drag.id !== item.id) return;
    const d = drag;
    setDrag(null);
    if (!d.moved) {
      router.push(`/panel/citas/${item.id}`);
      return;
    }
    const deltaMin = Math.round(d.dy / PX / STEP) * STEP;
    const colDelta = Math.round(d.dx / d.colWidth);
    const newCol = columns[Math.min(columns.length - 1, Math.max(0, d.colIndex + colDelta))]!;
    const duration = item.end - item.start;
    const newStart = Math.min(endMinute - duration, Math.max(startMinute, item.start + deltaMin));
    if (newStart === item.start && newCol.key === item.column) return;

    const before = local;
    setLocal((list) => list.map((x) => (x.id === item.id ? { ...x, start: newStart, end: newStart + duration, column: newCol.key } : x)));
    setMessage(null);
    start(async () => {
      const r = await moveAppointment({
        id: item.id,
        start: zonedToUtc(newCol.date, hhmm(newStart), timezone).toISOString(),
        ...(newCol.dentistId ? { dentistId: newCol.dentistId } : {}),
      });
      if (r.ok) {
        setMessage({ tone: "ok", text: fill(P.appts.moved, { time: hhmm(newStart) }) });
        router.refresh();
      } else {
        setLocal(before);
        setMessage({ tone: "error", text: r.error === "conflict" ? P.appts.conflict : P.common.error });
      }
    });
  };

  return (
    <div>
      {canDrag ? <p className="mb-3 text-small text-ink-soft print:hidden">{P.appts.dragHint}</p> : null}
      <p role="status" aria-live="polite" className={message ? `mb-3 rounded-[0.875rem] px-4 py-2.5 text-small ${message.tone === "ok" ? "bg-(--tint-1)" : "bg-[color-mix(in_oklab,var(--danger),var(--paper)_86%)]"}` : "sr-only"}>
        {message?.text}
      </p>
      <div className="overflow-x-auto rounded-[1.25rem] bg-paper-2 p-2 sm:p-3">
        <div className="grid min-w-max" style={{ gridTemplateColumns: `3.5rem repeat(${columns.length}, minmax(9.5rem, 1fr))` }}>
          {/* Cabeceras */}
          <div />
          {columns.map((c) => (
            <div key={c.key} className="px-2 pb-3 text-center">
              <p className="truncate font-medium first-letter:uppercase">{c.label}</p>
              {c.sub ? <p className="truncate text-[0.75rem] text-ink-soft">{c.sub}</p> : null}
            </div>
          ))}

          {/* Horas */}
          <div className="relative" style={{ height }}>
            {hours.map((m) => (
              <span key={m} className="tabular absolute right-2 -translate-y-1/2 text-[0.75rem] text-ink-soft" style={{ top: (m - startMinute) * PX }}>
                {hhmm(m)}
              </span>
            ))}
          </div>

          {/* Columnas */}
          <div ref={gridRef} className="contents">
            {columns.map((c) => (
              <div key={c.key} data-col className="relative border-l border-paper" style={{ height }}>
                {hours.map((m) => (
                  <span key={m} aria-hidden className="absolute inset-x-0 border-t border-paper/70" style={{ top: (m - startMinute) * PX }} />
                ))}
                {local
                  .filter((it) => it.column === c.key)
                  .map((it) => {
                    const dragging = drag?.id === it.id && drag.moved;
                    const top = (it.start - startMinute) * PX;
                    const h = Math.max(22, (it.end - it.start) * PX - 2);
                    const snapY = dragging ? Math.round(drag!.dy / PX / STEP) * STEP * PX : 0;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onPointerDown={(e) => onPointerDown(e, it)}
                        onPointerMove={onPointerMove}
                        onPointerUp={() => onPointerUp(it)}
                        onPointerCancel={() => setDrag(null)}
                        onClick={(e) => {
                          // Teclado (Enter/Espacio): abrir la cita
                          if (e.detail === 0) router.push(`/panel/citas/${it.id}`);
                        }}
                        aria-label={`${hhmm(it.start)}, ${it.patient}, ${it.service}, ${P.status[it.status]}`}
                        className={`absolute inset-x-1 touch-none overflow-hidden rounded-[0.625rem] px-2 py-1 text-left text-[0.75rem] leading-tight select-none ${TONE[it.status]} ${
                          dragging ? "z-20 cursor-grabbing opacity-95 shadow-[0_12px_28px_-10px_rgb(0_0_0/0.35)]" : `z-10 transition-[top,transform] duration-200 ease-(--ease-out) ${canDrag && it.status !== "cancelled" && it.status !== "completed" ? "cursor-grab" : ""}`
                        }`}
                        style={{ top, height: h, transform: dragging ? `translate(${drag!.dx}px, ${snapY}px)` : undefined }}
                      >
                        <span className="tabular block font-medium">
                          {hhmm(it.start)} {it.patient}
                        </span>
                        {h > 34 ? <span className="block truncate opacity-80">{it.service}</span> : null}
                        {h > 50 ? <span className="block truncate opacity-70">{it.extra}</span> : null}
                      </button>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
