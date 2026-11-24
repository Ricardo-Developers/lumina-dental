"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, Mail, MailOpen, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NumberInput, SaveBar, SelectInput, TextInput, Toggle } from "@/components/panel/forms";
import { fill, whatsappHref } from "@/lib/content/format";
import { P } from "@/lib/panel/strings";
import { inviteUser, saveBookingSettings, setMessageStatus, updateStaff } from "@/app/(panel)/panel/(app)/config-actions";

/* ---------- Mensajes ---------- */

export function MessageActions({ id, status, name, phone, email, subject, clinic }: { id: string; status: "new" | "read" | "archived"; name: string; phone: string | null; email: string | null; subject: string; clinic: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const set = (s: "new" | "read" | "archived") => start(async () => ((await setMessageStatus({ id, status: s })).ok ? router.refresh() : undefined));
  const reply = fill(P.messages.replyMessage, { name: name.split(" ")[0] ?? name, clinic });
  const M = P.messages;
  return (
    <div className="flex flex-wrap gap-2">
      {phone ? (
        <Button asChild size="sm" className="gap-1.5" onClick={() => status === "new" && set("read")}>
          <a href={whatsappHref(phone, reply)} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden className="size-4" />
            {M.replyWhatsapp}
          </a>
        </Button>
      ) : null}
      {email ? (
        <Button asChild size="sm" variant="light" className="gap-1.5" onClick={() => status === "new" && set("read")}>
          <a href={`mailto:${email}?subject=${encodeURIComponent(`Re: ${subject || clinic}`)}&body=${encodeURIComponent(reply)}`}>
            <Mail aria-hidden className="size-4" />
            {M.replyEmail}
          </a>
        </Button>
      ) : null}
      <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => set(status === "new" ? "read" : "new")} className="gap-1.5">
        <MailOpen aria-hidden className="size-4" />
        {status === "new" ? M.markRead : M.markNew}
      </Button>
      <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => set(status === "archived" ? "read" : "archived")} className="gap-1.5">
        <Archive aria-hidden className="size-4" />
        {status === "archived" ? M.unarchive : M.archive}
      </Button>
    </div>
  );
}

/* ---------- Reglas de reserva ---------- */

type BookingRules = { timezone: string; slot_step_minutes: number; min_notice_minutes: number; max_advance_days: number; max_future_per_phone: number; cancel_window_hours: number; auto_confirm: boolean };

export function BookingSettingsForm({ initial }: { initial: BookingRules }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const B = P.booking;
  const set = (patch: Partial<BookingRules>) => {
    setMsg(null);
    setV((x) => ({ ...x, ...patch }));
  };
  return (
    <section className="space-y-4 rounded-[1.25rem] bg-paper-2 p-5">
      <TextInput label={B.timezone} hint={B.timezoneHint} value={v.timezone} onChange={(timezone) => set({ timezone })} className="sm:max-w-sm" />
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberInput label={B.step} value={v.slot_step_minutes} onChange={(n) => set({ slot_step_minutes: n ?? 15 })} min={5} max={120} step={5} suffix="min" />
        <NumberInput label={B.minNotice} hint={B.minNoticeHint} value={v.min_notice_minutes} onChange={(n) => set({ min_notice_minutes: n ?? 0 })} min={0} step={15} suffix="min" />
        <NumberInput label={B.maxAdvance} value={v.max_advance_days} onChange={(n) => set({ max_advance_days: n ?? 60 })} min={1} max={365} suffix={B.days} />
        <NumberInput label={B.maxPerPhone} hint={B.maxPerPhoneHint} value={v.max_future_per_phone} onChange={(n) => set({ max_future_per_phone: n ?? 2 })} min={1} max={20} />
        <NumberInput label={B.cancelWindow} value={v.cancel_window_hours} onChange={(n) => set({ cancel_window_hours: n ?? 24 })} min={0} max={336} suffix={B.hours} />
      </div>
      <Toggle label={B.autoConfirm} hint={B.autoConfirmHint} checked={v.auto_confirm} onChange={(auto_confirm) => set({ auto_confirm })} />
      <SaveBar
        dirty={JSON.stringify(v) !== JSON.stringify(saved)}
        pending={pending}
        message={msg}
        onSave={() =>
          start(async () => {
            const r = await saveBookingSettings(v);
            if (r.ok) {
              setSaved(v);
              setMsg({ tone: "ok", text: P.common.saved });
              router.refresh();
            } else setMsg({ tone: "error", text: r.error === "invalid" ? P.common.invalid : P.common.forbidden });
          })
        }
      />
    </section>
  );
}

/* ---------- Usuarios ---------- */

type Role = "owner" | "admin" | "reception" | "dentist";
const roleOptions = (Object.keys(P.roles) as Role[]).map((r) => ({ value: r, label: `${P.roles[r]}: ${P.users.roleHelp[r]}` }));
const userError = (e: string) => P.users.errors[e as keyof typeof P.users.errors] ?? (e === "invalid" ? P.common.invalid : P.users.errors.generic);

export function StaffRow({ user, dentists, isSelf }: { user: { userId: string; name: string; email: string; role: Role; dentistId: string | null; active: boolean }; dentists: { id: string; name: string }[]; isSelf: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(user);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = v.role !== user.role || v.dentistId !== user.dentistId || v.active !== user.active;
  return (
    <li className="rounded-[1.25rem] bg-paper-2 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-display text-[1.25rem]">
          {user.name} {isSelf ? <span className="text-small text-ink-soft">({P.users.you})</span> : null}
        </p>
        <p className="text-small break-all text-ink-soft">{user.email}</p>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-[1.4fr_1fr_auto] md:items-end">
        <SelectInput label={P.users.role} value={v.role} onChange={(role) => setV({ ...v, role: role as Role })} options={roleOptions} />
        {v.role === "dentist" ? (
          <SelectInput label={P.users.dentist} value={v.dentistId ?? ""} onChange={(d) => setV({ ...v, dentistId: d || null })} options={[{ value: "", label: P.users.noDentist }, ...dentists.map((d) => ({ value: d.id, label: d.name }))]} />
        ) : (
          <span />
        )}
        <Toggle label={P.users.active} checked={v.active} onChange={(active) => setV({ ...v, active })} />
      </div>
      {dirty ? (
        <Button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await updateStaff({ userId: user.userId, role: v.role, dentistId: v.dentistId, active: v.active });
              if (r.ok) {
                setMsg({ tone: "ok", text: P.common.savedPrivate });
                router.refresh();
              } else {
                setV(user);
                setMsg({ tone: "error", text: userError(r.error) });
              }
            })
          }
          className="mt-3 px-5"
        >
          {P.common.save}
        </Button>
      ) : null}
      {msg ? (
        <p role={msg.tone === "error" ? "alert" : "status"} className={`mt-2 text-small ${msg.tone === "error" ? "text-danger" : "text-ink-soft"}`}>
          {msg.text}
        </p>
      ) : null}
    </li>
  );
}

export function InviteForm({ dentists }: { dentists: { id: string; name: string }[] }) {
  const router = useRouter();
  const [v, setV] = useState({ name: "", email: "", role: "reception" as Role, dentistId: null as string | null });
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="space-y-4 rounded-[1.25rem] bg-paper-2 p-5">
      <div>
        <h2 className="text-[1.25rem]">{P.users.invite}</h2>
        <p className="mt-1 text-small text-ink-soft">{P.users.inviteLead}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <TextInput label={P.users.name} value={v.name} onChange={(name) => setV({ ...v, name })} autoComplete="off" />
        <TextInput label={P.users.email} type="email" value={v.email} onChange={(email) => setV({ ...v, email })} autoComplete="off" />
        <SelectInput label={P.users.role} value={v.role} onChange={(role) => setV({ ...v, role: role as Role })} options={roleOptions} />
        {v.role === "dentist" ? (
          <SelectInput label={P.users.dentist} hint={P.users.dentistHint} value={v.dentistId ?? ""} onChange={(d) => setV({ ...v, dentistId: d || null })} options={[{ value: "", label: P.users.noDentist }, ...dentists.map((d) => ({ value: d.id, label: d.name }))]} />
        ) : null}
      </div>
      <Button
        type="button"
        disabled={pending || !v.name || !v.email}
        onClick={() =>
          start(async () => {
            const r = await inviteUser(v);
            if (r.ok) {
              setMsg({ tone: "ok", text: fill(P.users.sent, { email: v.email }) });
              setV({ name: "", email: "", role: "reception", dentistId: null });
              router.refresh();
            } else setMsg({ tone: "error", text: userError(r.error) });
          })
        }
        className="gap-2 px-5"
      >
        <Send aria-hidden className="size-4" />
        {P.users.send}
      </Button>
      {msg ? (
        <p role={msg.tone === "error" ? "alert" : "status"} className={`text-small ${msg.tone === "error" ? "text-danger" : ""}`}>
          {msg.text}
        </p>
      ) : null}
    </section>
  );
}
