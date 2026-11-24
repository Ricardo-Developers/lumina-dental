"use client";

import { Check } from "lucide-react";

/**
 * Opción elegible (botón de opción real, oculto a la vista): se recorre con
 * Tab y flechas, se marca con Espacio y se anuncia como "botón de opción".
 * Se hunde apenas al presionar y muestra un círculo con visto al elegirla.
 */
export function OptionCard({
  name,
  value,
  checked,
  onChange,
  children,
  className = "",
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      className={`group relative flex cursor-pointer gap-4 rounded-[1.25rem] p-5 transition-[background-color,box-shadow,transform] duration-(--dur-tap) ease-(--ease-out) active:scale-[0.985] has-focus-visible:ring-2 has-focus-visible:ring-brand has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-paper ${
        checked ? "bg-paper shadow-[inset_0_0_0_2px_var(--brand)]" : "bg-paper-2 hover:bg-paper-3"
      } ${className}`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} className="sr-only" />
      <span className="min-w-0 flex-1">{children}</span>
      <span
        aria-hidden
        className={`grid size-6 shrink-0 place-items-center rounded-full transition-colors duration-(--dur-tap) ${
          checked ? "bg-brand text-brand-ink" : "bg-paper text-transparent"
        }`}
      >
        <Check className="size-3.5" strokeWidth={3} />
      </span>
    </label>
  );
}
