"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { CalendarPlus, Check, Copy, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fill, telHref, whatsappHref } from "@/lib/content/format";
import { addDays, toLocal } from "@/lib/time/opening";
import { loadSlots } from "@/app/(reserva)/reservar/actions";
import { cancelAppointment, rescheduleAppointment } from "@/app/(reserva)/reservar/cita/actions";
import type { SitePages } from "@/lib/content/page-types";
import { StepTime, type SlotsState } from "./step-time";
import type { PickedSlot } from "./types";

type Props = {
  code: string;
  token: string;
  canChange: boolean;
  active: boolean;
  serviceSlug: string;
  locationSlug: string;
  dentistSlug: string;
  content: SitePages["cita"];
  booking: SitePages["reservar"];
  locale: string;
  timezone: string;
  maxAdvanceDays: number;
  cancelWindowHours: number;
  googleUrl: string;
  icsUrl: string;
  shareText: string;
  phone: string;
  phoneDisplay: string;
  whatsapp: string;
  whatsappMessage: string;
  whatsappLabel: string;
};

/** Acciones de la cita: calendario, compartir, copiar enlace, cambiar hora y cancelar. */
export function AppointmentActions(p: Props) {
  const router = useRouter();
  const [panel, setPanel] = useState<"none" | "reschedule" | "cancel">("none");
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const panelRef = useRef<HTMLDivElement>(null);
  const c = p.content;

  useEffect(() => {
    if (panel !== "none") panelRef.current?.querySelector<HTMLElement>("h2")?.focus();
  }, [panel]);

  const errorText = (code: string) => (code in p.booking.errors ? p.booking.errors[code as keyof typeof p.booking.errors] : p.booking.errors.generic);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.replace(/[?&]nueva=1/, ""));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const action = "inline-flex min-h-11 items-center gap-2 rounded-full bg-paper-2 px-5 font-medium transition-[background-color,transform] duration-(--dur-tap) ease-(--ease-out) hover:bg-paper-3 active:scale-[0.97]";

  return (
    <div>
      {message ? (
        <p role={message.tone === "error" ? "alert" : "status"} className={`mb-6 rounded-[1rem] p-4 ${message.tone === "ok" ? "bg-(--tint-1)" : "bg-[color-mix(in_oklab,var(--danger),var(--paper)_88%)]"}`}>
          {message.text}
        </p>
      ) : null}

      {p.active ? (
        <>
          <div className="flex flex-wrap gap-2">
            <a href={p.googleUrl} target="_blank" rel="noopener noreferrer" className={action}>
              <CalendarPlus aria-hidden className="size-4" />
              {c.googleCalendar}
            </a>
            <a href={p.icsUrl} className={action}>
              <CalendarPlus aria-hidden className="size-4" />
              {c.downloadIcs}
            </a>
            <a href={`https://wa.me/?text=${encodeURIComponent(p.shareText)}`} target="_blank" rel="noopener noreferrer" className={action}>
              <MessageCircle aria-hidden className="size-4" />
              {c.share}
            </a>
            <button type="button" onClick={copy} className={action} aria-live="polite">
              {copied ? <Check aria-hidden className="size-4 text-brand" /> : <Copy aria-hidden className="size-4" />}
              {c.saveLink}
            </button>
          </div>

          {p.canChange ? (
            <div className="mt-10 flex flex-wrap gap-3">
              <Button type="button" size="lg" aria-expanded={panel === "reschedule"} onClick={() => setPanel(panel === "reschedule" ? "none" : "reschedule")} className="px-7">
                {c.reschedule}
              </Button>
              <Button type="button" size="lg" variant="ghost" aria-expanded={panel === "cancel"} onClick={() => setPanel(panel === "cancel" ? "none" : "cancel")} className="px-7 text-danger hover:bg-[color-mix(in_oklab,var(--danger),var(--paper)_90%)] hover:text-danger">
                {c.cancel}
              </Button>
            </div>
          ) : (
            <div className="mt-10 rounded-[1.25rem] bg-paper-2 p-6">
              <p>{fill(c.tooLate, { hours: p.cancelWindowHours })}</p>
              <div className="mt-3 flex flex-wrap gap-x-6">
                <a href={telHref(p.phone)} className="inline-flex min-h-11 items-center gap-2 font-medium text-brand underline underline-offset-4">
                  <Phone aria-hidden className="size-4" />
                  {p.phoneDisplay}
                </a>
                <a href={whatsappHref(p.whatsapp, p.whatsappMessage)} className="inline-flex min-h-11 items-center gap-2 font-medium text-brand underline underline-offset-4">
                  <MessageCircle aria-hidden className="size-4" />
                  {p.whatsappLabel}
                </a>
              </div>
            </div>
          )}

          <div ref={panelRef}>
            {panel === "reschedule" ? (
              <Reschedule {...p} pending={pending} onDone={(r) => start(async () => {
                const res = await rescheduleAppointment({ code: p.code, token: p.token, start: r.start });
                if (res.ok) {
                  setPanel("none");
                  setMessage({ tone: "ok", text: c.rescheduled });
                  router.refresh();
                } else setMessage({ tone: "error", text: errorText(res.error) });
              })} />
            ) : null}
            {panel === "cancel" ? (
              <CancelPanel
                content={c}
                pending={pending}
                onKeep={() => setPanel("none")}
                onConfirm={(reason) =>
                  start(async () => {
                    const res = await cancelAppointment({ code: p.code, token: p.token, reason });
                    if (res.ok) {
                      setPanel("none");
                      setMessage({ tone: "ok", text: c.cancelled });
                      router.refresh();
                    } else setMessage({ tone: "error", text: errorText(res.error) });
                  })
                }
              />
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

function Reschedule(p: Props & { pending: boolean; onDone: (s: PickedSlot) => void }) {
  const [today] = useState(() => toLocal(new Date(), p.timezone).date);
  const [state, setState] = useState<SlotsState>({ status: "loading" });
  const [day, setDay] = useState<string | null>(null);
  const [picked, setPicked] = useState<PickedSlot | null>(null);
  const [reload, setReload] = useState(0);
  const maxDate = addDays(today, p.maxAdvanceDays);

  useEffect(() => {
    let cancelled = false;
    loadSlots({ service: p.serviceSlug, location: p.locationSlug, dentist: p.dentistSlug, from: today, days: 14 }).then((r) => {
      if (cancelled) return;
      if (!r.ok) return setState({ status: "error" });
      const last = r.days.at(-1)?.date ?? today;
      setState({ status: "ready", days: r.days, canLoadMore: last < maxDate, loadingMore: false });
      setDay(r.days.find((d) => d.slots.length)?.date ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [p.serviceSlug, p.locationSlug, p.dentistSlug, today, maxDate, reload]);

  const more = () => {
    if (state.status !== "ready") return;
    const from = addDays(state.days.at(-1)!.date, 1);
    setState({ ...state, loadingMore: true });
    loadSlots({ service: p.serviceSlug, location: p.locationSlug, dentist: p.dentistSlug, from, days: 14 }).then((r) =>
      setState((prev) => {
        if (prev.status !== "ready") return prev;
        if (!r.ok) return { ...prev, loadingMore: false };
        const days = [...prev.days, ...r.days];
        return { status: "ready", days, canLoadMore: days.at(-1)!.date < maxDate, loadingMore: false };
      }),
    );
  };

  return (
    <section className="mt-8 rounded-[1.5rem] bg-paper-2 p-5 animate-in fade-in-0 slide-in-from-bottom-2 duration-200 motion-reduce:slide-in-from-bottom-0 sm:p-8">
      <h2 tabIndex={-1} className="mb-6 text-[1.75rem] leading-tight outline-none">
        {p.content.rescheduleHeading}
      </h2>
      <StepTime
        calendar={p.booking.calendar}
        stripLabel={p.content.rescheduleHeading}
        locale={p.locale}
        slots={state}
        day={day}
        onDay={setDay}
        picked={picked}
        onPick={setPicked}
        onMore={more}
        onRetry={() => setReload((n) => n + 1)}
      />
      <Button type="button" size="lg" disabled={!picked || p.pending} onClick={() => picked && p.onDone(picked)} className="mt-8 w-full px-8 sm:w-auto">
        {p.pending ? p.booking.form.submitting : p.content.rescheduleConfirm}
      </Button>
    </section>
  );
}

function CancelPanel({ content, pending, onKeep, onConfirm }: { content: SitePages["cita"]; pending: boolean; onKeep: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  return (
    <section className="mt-8 rounded-[1.5rem] bg-paper-2 p-5 animate-in fade-in-0 slide-in-from-bottom-2 duration-200 motion-reduce:slide-in-from-bottom-0 sm:p-8">
      <h2 tabIndex={-1} className="text-[1.75rem] leading-tight outline-none">
        {content.cancelHeading}
      </h2>
      <p className="mt-2 text-ink-soft">{content.cancelText}</p>
      <label htmlFor="motivo-cancelacion" className="mt-6 block font-medium">
        {content.cancelReason}
      </label>
      <textarea
        id="motivo-cancelacion"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={3}
        maxLength={500}
        className="mt-2 w-full rounded-[0.875rem] bg-paper px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-brand"
      />
      <div className="mt-6 flex flex-wrap gap-3">
        <Button type="button" size="lg" disabled={pending} onClick={() => onConfirm(reason)} className="bg-danger px-7 text-white hover:bg-[color-mix(in_oklab,var(--danger),black_15%)]">
          {content.cancelConfirm}
        </Button>
        <Button type="button" size="lg" variant="ghost" onClick={onKeep} className="px-7">
          {content.cancelKeep}
        </Button>
      </div>
    </section>
  );
}
