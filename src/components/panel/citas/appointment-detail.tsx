"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fill, whatsappHref } from "@/lib/content/format";
import { P } from "@/lib/panel/strings";
import { moveAppointment, regenerateLink, saveNotes, setStatus } from "@/app/(panel)/panel/(app)/citas/actions";
import { zonedToUtc } from "@/lib/booking/zoned-time";

type Status = "pending" | "confirmed" | "completed" | "cancelled" | "no_show";

const field = "mt-1.5 h-11 w-full rounded-[0.75rem] bg-paper px-3 outline-none focus-visible:ring-2 focus-visible:ring-brand";

/** Acciones de la ficha de una cita (estado, notas, mover, enlace para el paciente). */
export function AppointmentDetailActions(p: {
  id: string;
  code: string;
  status: Status;
  notes: string;
  patientFirstName: string;
  phone: string;
  localDate: string;
  localTime: string;
  dentistId: string;
  dentists: { id: string; name: string }[];
  timezone: string;
  clinic: string;
  siteUrl: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [notes, setNotes] = useState(p.notes);
  const [reason, setReason] = useState("");
  const [askCancel, setAskCancel] = useState(false);
  const [date, setDate] = useState(p.localDate);
  const [time, setTime] = useState(p.localTime);
  const [dentist, setDentist] = useState(p.dentistId);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const active = p.status === "pending" || p.status === "confirmed";

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, okText: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setMsg({ tone: "ok", text: okText });
        router.refresh();
      } else setMsg({ tone: "error", text: r.error === "conflict" ? P.appts.conflict : r.error === "forbidden" ? P.common.forbidden : P.common.error });
    });

  const statusButtons: { status: Status; label: string; show: boolean }[] = [
    { status: "confirmed", label: P.appts.detail.confirm, show: p.status === "pending" },
    { status: "completed", label: P.appts.detail.complete, show: active },
    { status: "no_show", label: P.appts.detail.noShow, show: active },
  ];

  return (
    <div className="space-y-6">
      {msg ? (
        <p role={msg.tone === "error" ? "alert" : "status"} className={`rounded-[0.875rem] px-4 py-3 text-small ${msg.tone === "ok" ? "bg-(--tint-1)" : "bg-[color-mix(in_oklab,var(--danger),var(--paper)_86%)]"}`}>
          {msg.text}
        </p>
      ) : null}

      {active ? (
        <section className="rounded-[1.25rem] bg-paper-2 p-5">
          <h2 className="text-[1.25rem]">{P.appts.detail.actions}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {statusButtons
              .filter((b) => b.show)
              .map((b) => (
                <Button key={b.status} type="button" disabled={pending} variant={b.status === "confirmed" ? "default" : "light"} onClick={() => run(() => setStatus({ id: p.id, status: b.status }), P.common.savedPrivate)} className="px-5">
                  {b.label}
                </Button>
              ))}
            <Button type="button" variant="ghost" disabled={pending} onClick={() => setAskCancel((v) => !v)} aria-expanded={askCancel} className="px-5 text-danger hover:text-danger">
              {P.appts.detail.cancel}
            </Button>
          </div>
          {askCancel ? (
            <div className="mt-4 rounded-[1rem] bg-paper p-4">
              <label htmlFor="motivo" className="block text-small font-medium">
                {P.appts.detail.cancelReason}
              </label>
              <textarea id="motivo" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={500} className="mt-1.5 w-full rounded-[0.75rem] bg-paper-2 px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-brand" />
              <Button type="button" disabled={pending} onClick={() => run(() => setStatus({ id: p.id, status: "cancelled", reason }), P.common.savedPrivate)} className="mt-3 bg-danger px-5 text-white hover:bg-[color-mix(in_oklab,var(--danger),black_15%)]">
                {P.appts.detail.cancel}
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {active && p.canManage ? (
        <section className="rounded-[1.25rem] bg-paper-2 p-5">
          <h2 className="text-[1.25rem]">{P.appts.detail.reschedule}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="text-small font-medium">
              {P.appts.detail.date}
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
            </label>
            <label className="text-small font-medium">
              {P.appts.detail.time}
              <input type="time" step={900} value={time} onChange={(e) => setTime(e.target.value)} className={field} />
            </label>
            <label className="text-small font-medium">
              {P.appts.detail.dentist}
              <select value={dentist} onChange={(e) => setDentist(e.target.value)} className={field}>
                {p.dentists.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Button
            type="button"
            disabled={pending || (date === p.localDate && time === p.localTime && dentist === p.dentistId)}
            onClick={() => run(() => moveAppointment({ id: p.id, start: zonedToUtc(date, time, p.timezone).toISOString(), dentistId: dentist }), fill(P.appts.moved, { time }))}
            className="mt-4 px-5"
          >
            {P.appts.detail.saveReschedule}
          </Button>
        </section>
      ) : null}

      <section className="rounded-[1.25rem] bg-paper-2 p-5">
        <label htmlFor="notas" className="text-[1.25rem] font-display">
          {P.appts.detail.internalNotes}
        </label>
        <textarea id="notas" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={4000} className="mt-3 w-full rounded-[0.75rem] bg-paper px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-brand" />
        <Button type="button" variant="light" disabled={pending || notes === p.notes} onClick={() => run(() => saveNotes({ id: p.id, notes }), P.common.savedPrivate)} className="mt-3 px-5">
          {P.appts.detail.saveNotes}
        </Button>
      </section>

      {active && p.canManage ? (
        <section className="rounded-[1.25rem] bg-paper-2 p-5">
          <h2 className="text-[1.25rem]">{P.appts.detail.link}</h2>
          <p className="mt-1 text-small text-ink-soft">{P.appts.detail.linkLead}</p>
          {link ? (
            <div className="mt-4 space-y-3">
              <p className="rounded-[0.75rem] bg-paper px-3 py-2 text-small break-all">{link}</p>
              <div className="flex flex-wrap gap-2">
                <Button asChild className="gap-2 px-5">
                  <a href={whatsappHref(p.phone, fill(P.appts.detail.linkMessage, { name: p.patientFirstName, clinic: p.clinic, code: p.code, link }))} target="_blank" rel="noopener noreferrer">
                    <MessageCircle aria-hidden className="size-4" />
                    {P.appts.detail.sendWhatsapp}
                  </a>
                </Button>
                <Button
                  type="button"
                  variant="light"
                  className="gap-2 px-5"
                  onClick={async () => {
                    await navigator.clipboard.writeText(link);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  }}
                >
                  {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
                  {copied ? P.appts.detail.copied : P.appts.detail.copy}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="light"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await regenerateLink({ id: p.id });
                  if (r.ok) setLink(`${p.siteUrl}/reservar/cita/${r.code}?t=${r.token}`);
                  else setMsg({ tone: "error", text: P.common.error });
                })
              }
              className="mt-4 px-5"
            >
              {P.appts.detail.newLink}
            </Button>
          )}
        </section>
      ) : null}
    </div>
  );
}
