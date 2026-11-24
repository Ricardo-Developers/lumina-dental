"use client";

import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { ArrowLeft, Check, MessageCircle, Phone } from "lucide-react";
import { fill, telHref, whatsappHref } from "@/lib/content/format";
import { requestHuman, type HumanErrorField, type HumanState } from "@/lib/assistant/human-action";
import type { AssistantTexts } from "@/lib/assistant/types";
import type { ContactInfo } from "@/lib/content/types";
import { setView, userQuestions } from "./chat-store";

const field = "mt-1.5 block min-h-12 w-full rounded-[0.875rem] bg-paper px-4 text-base text-ink ring-1 ring-line ring-inset outline-none focus-visible:ring-2 focus-visible:ring-brand aria-invalid:ring-2 aria-invalid:ring-danger";
const pill = "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-4 font-medium transition-[transform,background-color] duration-(--dur-tap) active:scale-[0.97]";

/** Pedir que llamen: llega al panel (Mensajes) con las preguntas que hizo en el chat. */
export function HumanForm({ texts, contact, labels }: { texts: AssistantTexts; contact: ContactInfo; labels: { call: string; whatsapp: string } }) {
  const t = texts.human;
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<HumanState>({ status: "idle" });
  const [pending, start] = useTransition();
  const errs: HumanErrorField[] = state.status === "error" ? state.fields : [];
  const err = (f: HumanErrorField) => errs.includes(f);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    start(async () => {
      const result = await requestHuman({
        name: String(data.get("name") ?? ""),
        phone: String(data.get("phone") ?? ""),
        message: String(data.get("message") ?? ""),
        consent: data.get("consent") === "on",
        questions: userQuestions(),
      });
      setState(result);
      if (result.status === "error" && result.fields[0]) {
        requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      }
    });
  };

  return (
    <div>
      <button type="button" onClick={() => setView("chat")} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[0.9375rem] font-medium hover:bg-paper-2">
        <ArrowLeft aria-hidden className="size-4" />
        {t.back}
      </button>
      <h3 className="mt-3 font-display text-[1.5rem] leading-tight">{t.heading}</h3>
      <p className="mt-1.5 text-ink-soft">{t.text}</p>

      <div className="mt-4 flex gap-2">
        <a href={whatsappHref(contact.whatsapp, contact.whatsappMessage)} target="_blank" rel="noopener noreferrer" className={`${pill} bg-brand text-brand-ink`}>
          <MessageCircle aria-hidden className="size-5" />
          {labels.whatsapp}
        </a>
        <a href={telHref(contact.phone)} className={`${pill} bg-paper-2 text-ink hover:bg-paper-3`}>
          <Phone aria-hidden className="size-5" />
          {labels.call}
        </a>
      </div>

      {state.status === "success" ? (
        <p role="status" className="mt-6 flex gap-2 rounded-[1rem] bg-paper-2 p-4">
          <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
          {fill(t.success, { name: state.name })}
        </p>
      ) : (
        <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor={`${id}-name`} className="font-medium">
              {t.name}
            </label>
            <input id={`${id}-name`} name="name" autoComplete="name" required maxLength={80} aria-invalid={err("name")} aria-describedby={err("name") ? `${id}-name-e` : undefined} className={field} />
            {err("name") ? (
              <p id={`${id}-name-e`} className="mt-1 text-small text-danger">
                {t.errors.name}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor={`${id}-phone`} className="font-medium">
              {t.phone}
            </label>
            <input id={`${id}-phone`} name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={25} aria-invalid={err("phone")} aria-describedby={err("phone") ? `${id}-phone-e` : undefined} className={field} />
            {err("phone") ? (
              <p id={`${id}-phone-e`} className="mt-1 text-small text-danger">
                {t.errors.phone}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor={`${id}-msg`} className="font-medium">
              {t.message} <span className="font-normal text-ink-soft">({t.optional})</span>
            </label>
            <textarea id={`${id}-msg`} name="message" rows={2} maxLength={500} className={`${field} py-3`} />
          </div>
          <div>
            <label className="flex min-h-11 items-start gap-3">
              <input
                type="checkbox"
                name="consent"
                aria-invalid={err("consent")}
                aria-describedby={err("consent") ? `${id}-consent-e` : undefined}
                className="mt-1 size-5 shrink-0 accent-[var(--brand)]"
              />
              <span className="text-small">
                {t.consent}{" "}
                <Link href="/privacidad" className="underline underline-offset-4">
                  {t.consentLink}
                </Link>
              </span>
            </label>
            {err("consent") ? (
              <p id={`${id}-consent-e`} className="mt-1 text-small text-danger">
                {t.errors.consent}
              </p>
            ) : null}
          </div>
          {state.status === "error" && state.form ? (
            <p role="alert" className="text-small text-danger">
              {t.errors[state.form]}
            </p>
          ) : null}
          <button type="submit" disabled={pending} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-6 font-medium text-brand-ink transition-[transform,opacity] duration-(--dur-tap) active:scale-[0.97] disabled:opacity-60">
            {pending ? t.submitting : t.submit}
          </button>
        </form>
      )}
    </div>
  );
}
