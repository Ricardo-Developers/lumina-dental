"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fill } from "@/lib/content/format";
import type { SitePages } from "@/lib/content/page-types";
import type { ContactFields, ContactState } from "@/lib/contact/schema";
import { sendContactMessage } from "@/app/(site)/contacto/actions";

type Labels = SitePages["contacto"]["form"];

const initial: ContactState = { status: "idle" };

/** Formulario de contacto. "Enviar otro mensaje" lo vuelve a montar limpio. */
export function ContactForm({ labels, privacyHref }: { labels: Labels; privacyHref: string }) {
  const [round, setRound] = useState(0);
  return <ContactFormRound key={round} labels={labels} privacyHref={privacyHref} onAgain={() => setRound((r) => r + 1)} />;
}

function ContactFormRound({ labels, privacyHref, onAgain }: { labels: Labels; privacyHref: string; onAgain: () => void }) {
  const [state, action, pending] = useActionState(sendContactMessage, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const id = useId();

  // Tras un error, el foco va al primer campo con problema; tras enviar, al mensaje de éxito
  useEffect(() => {
    if (state.status === "error") {
      const first = formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']");
      first?.focus();
    }
    if (state.status === "success") successRef.current?.focus();
  }, [state]);

  if (state.status === "success") {
    return (
      <div ref={successRef} tabIndex={-1} role="status" className="rounded-[1.25rem] bg-paper p-8 outline-none md:p-10">
        <span aria-hidden className="grid size-12 place-items-center rounded-full bg-brand text-brand-ink">
          <Check className="size-5" />
        </span>
        <h3 className="mt-6 text-[1.75rem] leading-tight">{labels.successTitle}</h3>
        <p className="mt-3 max-w-[44ch] text-ink-soft">{fill(labels.successText, { name: state.name })}</p>
        <button
          type="button"
          onClick={onAgain}
          className="mt-6 inline-flex min-h-11 items-center font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
        >
          {labels.sendAnother}
        </button>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" ? state.values : {};
  const formError = state.status === "error" ? state.formError : undefined;

  const field = (name: ContactFields, label: string, opts: { type?: string; autoComplete?: string; optional?: boolean; multiline?: boolean; inputMode?: "tel" | "email" } = {}) => {
    const code = errors[name];
    const inputId = `${id}-${name}`;
    const errorId = `${inputId}-error`;
    const common = {
      id: inputId,
      name,
      defaultValue: values[name] ?? "",
      "aria-invalid": code ? true : undefined,
      "aria-describedby": code ? errorId : undefined,
      className:
        "w-full rounded-[0.875rem] bg-paper px-4 text-[1rem] outline-none ring-1 ring-transparent transition-shadow duration-(--dur-tap) focus-visible:ring-2 focus-visible:ring-brand aria-[invalid=true]:ring-danger",
    };
    return (
      <div>
        <label htmlFor={inputId} className="block font-medium">
          {label} {opts.optional ? <span className="font-normal text-ink-soft">({labels.optional})</span> : null}
        </label>
        {opts.multiline ? (
          <textarea {...common} rows={5} className={`${common.className} mt-2 min-h-36 py-3`} />
        ) : (
          <input {...common} type={opts.type ?? "text"} inputMode={opts.inputMode} autoComplete={opts.autoComplete} className={`${common.className} mt-2 h-13`} />
        )}
        {code ? (
          <p id={errorId} className="mt-2 text-small text-danger">
            {labels.errors[code]}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <form ref={formRef} action={action} noValidate className="space-y-5">
      {field("name", labels.name, { autoComplete: "name" })}
      <div className="grid gap-5 sm:grid-cols-2">
        {field("phone", labels.phone, { type: "tel", autoComplete: "tel", inputMode: "tel", optional: true })}
        {field("email", labels.email, { type: "email", autoComplete: "email", inputMode: "email", optional: true })}
      </div>
      {field("subject", labels.subject, { optional: true })}
      {field("message", labels.message, { multiline: true })}

      {/* Campo trampa para programas automáticos: oculto para personas y lectores de pantalla */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-company`}>Empresa</label>
        <input id={`${id}-company`} name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {formError ? (
        <p role="alert" className="rounded-[0.875rem] bg-[color-mix(in_oklab,var(--danger),var(--paper)_88%)] px-4 py-3 text-small">
          {labels.errors[formError]}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
        <Button type="submit" size="lg" disabled={pending} className="px-8">
          {pending ? labels.sending : labels.submit}
        </Button>
        <p className="max-w-[40ch] text-small text-ink-soft">
          {labels.privacy}{" "}
          <a href={privacyHref} className="underline underline-offset-4 hover:text-ink">
            {labels.privacyLink}
          </a>
        </p>
      </div>
    </form>
  );
}
