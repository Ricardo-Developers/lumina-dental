"use client";

import Image from "next/image";
import { useEffect, useId } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { P } from "@/lib/panel/strings";

/**
 * Piezas de formulario del panel: todas con etiqueta visible, foco claro y
 * área táctil de al menos 44 px. Se usan en todas las pantallas de edición.
 */

export const inputClass =
  "mt-1.5 h-11 w-full rounded-[0.75rem] bg-paper px-3 text-[0.9375rem] outline-none transition-shadow duration-(--dur-tap) focus-visible:ring-2 focus-visible:ring-brand aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-danger";
const labelClass = "block text-small font-medium";

export function Field({ label, hint, optional, children, className = "" }: { label: string; hint?: string; optional?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <label className={`${labelClass} ${className}`}>
      {label} {optional ? <span className="font-normal text-ink-soft">({P.common.optional})</span> : null}
      {children}
      {hint ? <span className="mt-1 block text-[0.8125rem] font-normal text-ink-soft">{hint}</span> : null}
    </label>
  );
}

export function TextInput({ label, value, onChange, hint, optional, type = "text", className = "", ...rest }: { label: string; value: string; onChange: (v: string) => void; hint?: string; optional?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <Field label={label} hint={hint} optional={optional} className={className}>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} {...rest} className={inputClass} />
    </Field>
  );
}

export function NumberInput({ label, value, onChange, hint, min, max, step = 1, suffix }: { label: string; value: number | null; onChange: (v: number | null) => void; hint?: string; min?: number; max?: number; step?: number; suffix?: string }) {
  return (
    <Field label={label} hint={hint}>
      <span className="relative block">
        <input
          type="number"
          inputMode="decimal"
          value={value ?? ""}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
          className={`${inputClass} tabular ${suffix ? "pr-14" : ""}`}
        />
        {suffix ? <span className="pointer-events-none absolute top-1/2 right-3 mt-0.75 -translate-y-1/2 text-small text-ink-soft">{suffix}</span> : null}
      </span>
    </Field>
  );
}

export function TextArea({ label, value, onChange, hint, optional, rows = 4, maxLength }: { label: string; value: string; onChange: (v: string) => void; hint?: string; optional?: boolean; rows?: number; maxLength?: number }) {
  return (
    <Field label={label} hint={hint} optional={optional}>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} maxLength={maxLength} className={`${inputClass} h-auto py-2.5 leading-relaxed`} />
    </Field>
  );
}

export function SelectInput({ label, value, onChange, options, hint }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Interruptor de sí/no (un checkbox real, con su texto). */
export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 rounded-[0.875rem] bg-paper px-4 py-3">
      <label htmlFor={id} className="cursor-pointer">
        <span className="block font-medium">{label}</span>
        {hint ? <span className="mt-0.5 block text-[0.8125rem] text-ink-soft">{hint}</span> : null}
      </label>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span aria-hidden className="h-7 w-12 rounded-full bg-paper-3 transition-colors duration-(--dur-tap) peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2" />
        <span aria-hidden className="absolute top-1 left-1 size-5 rounded-full bg-paper shadow-[0_1px_2px_rgb(0_0_0/0.2)] transition-transform duration-(--dur-tap) ease-(--ease-out) peer-checked:translate-x-5" />
      </span>
    </div>
  );
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [it] = copy.splice(from, 1);
  copy.splice(to, 0, it!);
  return copy;
}

/** Lista de textos cortos: agregar, quitar y ordenar. */
export function ListEditor({ label, items, onChange, hint, addLabel = P.common.add }: { label: string; items: string[]; onChange: (v: string[]) => void; hint?: string; addLabel?: string }) {
  return (
    <fieldset>
      <legend className={labelClass}>{label}</legend>
      {hint ? <p className="mt-1 text-[0.8125rem] text-ink-soft">{hint}</p> : null}
      <ul className="mt-2 space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <input value={item} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} aria-label={`${label} ${i + 1}`} className={`${inputClass} mt-0 min-w-0 flex-1`} />
            <RowButtons index={i} count={items.length} onMove={(to) => onChange(move(items, i, to))} onRemove={() => onChange(items.filter((_, j) => j !== i))} />
          </li>
        ))}
      </ul>
      <Button type="button" variant="ghost" onClick={() => onChange([...items, ""])} className="mt-2 gap-1.5 px-3">
        <Plus aria-hidden className="size-4" />
        {addLabel}
      </Button>
    </fieldset>
  );
}

function RowButtons({ index, count, onMove, onRemove }: { index: number; count: number; onMove: (to: number) => void; onRemove: () => void }) {
  const btn = "grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-paper-3 hover:text-ink disabled:opacity-30";
  return (
    <>
      <button type="button" className={btn} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={P.common.moveUp}>
        <ArrowUp aria-hidden className="size-4" />
      </button>
      <button type="button" className={btn} disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label={P.common.moveDown}>
        <ArrowDown aria-hidden className="size-4" />
      </button>
      <button type="button" className={btn} onClick={onRemove} aria-label={P.common.remove}>
        <X aria-hidden className="size-4" />
      </button>
    </>
  );
}

export type RepeaterField = { key: string; label: string; multiline?: boolean };

/** Lista de bloques con varios campos (pasos, preguntas, valores…). */
export function Repeater<T extends Record<string, string>>({ label, items, onChange, fields, empty, addLabel = P.common.add }: { label: string; items: T[]; onChange: (v: T[]) => void; fields: RepeaterField[]; empty: T; addLabel?: string }) {
  return (
    <fieldset>
      <legend className={labelClass}>{label}</legend>
      <ol className="mt-2 space-y-3">
        {items.map((item, i) => (
          <li key={i} className="rounded-[1rem] bg-paper p-3">
            <div className="flex items-start gap-2">
              <span className="tabular mt-3 w-6 shrink-0 text-center text-small text-ink-soft">{i + 1}</span>
              <div className="grid min-w-0 flex-1 gap-3">
                {fields.map((f) =>
                  f.multiline ? (
                    <TextArea key={f.key} label={f.label} value={item[f.key] ?? ""} rows={2} onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} />
                  ) : (
                    <TextInput key={f.key} label={f.label} value={item[f.key] ?? ""} onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} />
                  ),
                )}
              </div>
              <div className="flex flex-col">
                <RowButtons index={i} count={items.length} onMove={(to) => onChange(move(items, i, to))} onRemove={() => onChange(items.filter((_, j) => j !== i))} />
              </div>
            </div>
          </li>
        ))}
      </ol>
      <Button type="button" variant="ghost" onClick={() => onChange([...items, { ...empty }])} className="mt-2 gap-1.5 px-3">
        <Plus aria-hidden className="size-4" />
        {addLabel}
      </Button>
    </fieldset>
  );
}

export type HoursRange = { weekday: number; start: string; end: string };
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** Horario semanal: por día, una o varias franjas (p. ej. 09:00 a 13:00 y 15:00 a 20:00). */
export function WeeklyHoursEditor({ label, value, onChange, weekdays, closedLabel, addLabel }: { label: string; value: HoursRange[]; onChange: (v: HoursRange[]) => void; weekdays: readonly string[]; closedLabel: string; addLabel: string }) {
  return (
    <fieldset>
      <legend className={labelClass}>{label}</legend>
      <div className="mt-2 space-y-2">
        {WEEK.map((wd) => {
          const ranges = value.map((r, i) => ({ ...r, i })).filter((r) => r.weekday === wd);
          return (
            <div key={wd} className="grid gap-2 rounded-[0.875rem] bg-paper px-3 py-2 sm:grid-cols-[8rem_1fr] sm:items-center">
              <span className="font-medium">{weekdays[wd]}</span>
              <div className="flex flex-wrap items-center gap-2">
                {ranges.length === 0 ? <span className="text-small text-ink-soft">{closedLabel}</span> : null}
                {ranges.map((r) => (
                  <span key={r.i} className="inline-flex items-center gap-1 rounded-full bg-paper-2 py-1 pr-1 pl-3">
                    <input type="time" step={900} value={r.start} aria-label={`${weekdays[wd]} ${P.common.from}`} onChange={(e) => onChange(value.map((x, j) => (j === r.i ? { ...x, start: e.target.value } : x)))} className="tabular h-9 rounded-[0.5rem] bg-transparent text-small outline-none focus-visible:ring-2 focus-visible:ring-brand" />
                    <span className="text-small text-ink-soft">{P.common.rangeSep}</span>
                    <input type="time" step={900} value={r.end} aria-label={`${weekdays[wd]} ${P.common.to}`} onChange={(e) => onChange(value.map((x, j) => (j === r.i ? { ...x, end: e.target.value } : x)))} className="tabular h-9 rounded-[0.5rem] bg-transparent text-small outline-none focus-visible:ring-2 focus-visible:ring-brand" />
                    <button type="button" onClick={() => onChange(value.filter((_, j) => j !== r.i))} aria-label={P.common.remove} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-paper-3">
                      <X aria-hidden className="size-3.5" />
                    </button>
                  </span>
                ))}
                <button type="button" onClick={() => onChange([...value, { weekday: wd, start: ranges.at(-1)?.end ?? "09:00", end: "13:00" }])} className="inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-small text-brand hover:bg-paper-2">
                  <Plus aria-hidden className="size-3.5" />
                  {addLabel}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Elegir una imagen ya subida (vista previa incluida). */
export function ImageSelect({ label, value, onChange, images, optional }: { label: string; value: string | null; onChange: (v: string | null) => void; images: { path: string; alt: string }[]; optional?: boolean }) {
  return (
    <Field label={label} optional={optional}>
      <span className="mt-1.5 flex items-center gap-3">
        <span className="relative block size-16 shrink-0 overflow-hidden rounded-[0.75rem] bg-paper-3">{value ? <Image src={value} alt="" fill sizes="64px" className="object-cover" /> : null}</span>
        <select value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} className={`${inputClass} mt-0`}>
          <option value="">{P.common.none}</option>
          {images.map((img) => (
            <option key={img.path} value={img.path}>
              {img.alt || img.path.split("/").pop()}
            </option>
          ))}
        </select>
      </span>
    </Field>
  );
}

/**
 * Barra para guardar: fija abajo, avisa si hay cambios sin guardar y pide
 * confirmación al salir de la página con cambios pendientes.
 */
export function SaveBar({ dirty, pending, onSave, message }: { dirty: boolean; pending: boolean; onSave: () => void; message: { tone: "ok" | "error"; text: string } | null }) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-8 flex flex-wrap items-center justify-end gap-3 bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10" /* taste-skill-ignore: barra fija que flota sobre el formulario */>
      <p role="status" aria-live="polite" className={`mr-auto text-small ${message?.tone === "error" ? "text-danger" : "text-ink-soft"}`}>
        {message?.text ?? (dirty ? P.common.unsaved : "")}
      </p>
      <Button type="button" size="lg" disabled={!dirty || pending} onClick={onSave} className="px-8">
        {pending ? P.common.saving : P.common.save}
      </Button>
    </div>
  );
}
