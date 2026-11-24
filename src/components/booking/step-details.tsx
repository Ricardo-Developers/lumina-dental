"use client";

import Link from "next/link";
import { useId } from "react";
import type { WizardData } from "./types";

export type DetailsValues = { name: string; phone: string; email: string; notes: string; consent: boolean };
export type DetailsErrors = Partial<Record<"name" | "phone" | "email" | "consent", true>>;

/** Validación en el navegador (el servidor vuelve a validar con Zod). */
export function validateDetails(v: DetailsValues): DetailsErrors {
  const e: DetailsErrors = {};
  if (v.name.trim().length < 3) e.name = true;
  if (v.phone.replace(/\D/g, "").length < 9) e.phone = true;
  if (v.email.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = true;
  if (!v.consent) e.consent = true;
  return e;
}

/** Paso 5: datos del paciente. Lo escrito se conserva aunque vuelvas a otro paso. */
export function StepDetails({
  data,
  values,
  errors,
  onChange,
}: {
  data: WizardData;
  values: DetailsValues;
  errors: DetailsErrors;
  onChange: (v: Partial<DetailsValues>) => void;
}) {
  const f = data.content.form;
  const id = useId();
  const input =
    "mt-2 h-13 w-full rounded-[0.875rem] bg-paper-2 px-4 text-[1rem] outline-none transition-shadow duration-(--dur-tap) focus-visible:ring-2 focus-visible:ring-brand aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-danger";
  const field = (
    key: "name" | "phone" | "email",
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    hint?: string,
    optional?: boolean,
  ) => {
    const err = errors[key];
    const hintId = hint ? `${id}-${key}-hint` : undefined;
    const errId = err ? `${id}-${key}-err` : undefined;
    return (
      <div>
        <label htmlFor={`${id}-${key}`} className="block font-medium">
          {label} {optional ? <span className="font-normal text-ink-soft">({f.optional})</span> : null}
        </label>
        <input
          id={`${id}-${key}`}
          value={values[key]}
          onChange={(e) => onChange({ [key]: e.target.value })}
          aria-invalid={err ? true : undefined}
          aria-describedby={[errId, hintId].filter(Boolean).join(" ") || undefined}
          className={input}
          {...props}
        />
        {err ? (
          <p id={errId} className="mt-2 text-small text-danger">
            {f.errors[key]}
          </p>
        ) : null}
        {hint ? (
          <p id={hintId} className="mt-2 text-small text-ink-soft">
            {hint}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {field("name", f.name, { autoComplete: "name", autoCapitalize: "words", enterKeyHint: "next" })}
      {field("phone", f.phone, { type: "tel", inputMode: "tel", autoComplete: "tel", enterKeyHint: "next" }, f.phoneHint)}
      {field("email", f.email, { type: "email", inputMode: "email", autoComplete: "email", enterKeyHint: "next" }, f.emailHint, true)}
      <div>
        <label htmlFor={`${id}-notes`} className="block font-medium">
          {f.notes} <span className="font-normal text-ink-soft">({f.optional})</span>
        </label>
        <textarea
          id={`${id}-notes`}
          value={values.notes}
          onChange={(e) => onChange({ notes: e.target.value })}
          rows={3}
          maxLength={500}
          aria-describedby={`${id}-notes-hint`}
          className="mt-2 w-full rounded-[0.875rem] bg-paper-2 px-4 py-3 text-[1rem] outline-none focus-visible:ring-2 focus-visible:ring-brand"
        />
        <p id={`${id}-notes-hint`} className="mt-2 text-small text-ink-soft">
          {f.notesHint}
        </p>
      </div>
      <div>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={values.consent}
            onChange={(e) => onChange({ consent: e.target.checked })}
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? `${id}-consent-err` : undefined}
            className="mt-0.5 size-5 shrink-0 accent-(--brand)"
          />
          <span className="text-small leading-relaxed">
            {f.consent}{" "}
            <Link href="/privacidad" target="_blank" className="underline underline-offset-4 hover:text-brand">
              {f.consentLink}
            </Link>
            .
          </span>
        </label>
        {errors.consent ? (
          <p id={`${id}-consent-err`} className="mt-2 text-small text-danger">
            {f.errors.consent}
          </p>
        ) : null}
      </div>
    </div>
  );
}
