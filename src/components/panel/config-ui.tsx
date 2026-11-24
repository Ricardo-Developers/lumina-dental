"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, ArrowDown, ArrowUp, CheckCircle2, FlaskConical, Mail, MailOpen, MessageCircle, Plus, Send, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NumberInput, SaveBar, SelectInput, TextInput, Toggle } from "@/components/panel/forms";
import { fill, whatsappHref } from "@/lib/content/format";
import { P } from "@/lib/panel/strings";
import { AI_MODELS, AI_MODELS_UPDATED } from "@/config/ai-models";
import type { AiAttempt } from "@/lib/assistant/openrouter";
import { inviteUser, saveAssistantSettings, saveBookingSettings, setMessageStatus, testAiModels, updateStaff } from "@/app/(panel)/panel/(app)/config-actions";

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

/* ---------- Asistente ---------- */

type AssistantForm = { enabled: boolean; aiEnabled: boolean; models: string[]; dailyAiLimit: number };

export function AssistantSettingsForm({ initial, hasKey, usage }: { initial: AssistantForm; hasKey: boolean; usage: number }) {
  const router = useRouter();
  const A = P.assistant;
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [testing, startTest] = useTransition();
  const [tests, setTests] = useState<Record<string, AiAttempt>>({});
  const [testError, setTestError] = useState<string | null>(null);
  const [toAdd, setToAdd] = useState("");
  const set = (patch: Partial<AssistantForm>) => {
    setMsg(null);
    setV((x) => ({ ...x, ...patch }));
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= v.models.length) return;
    const models = [...v.models];
    const [it] = models.splice(from, 1);
    models.splice(to, 0, it!);
    set({ models });
  };
  const available = AI_MODELS.filter((m) => !v.models.includes(m.id));
  const dateFmt = (iso: string) => new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));

  return (
    <section className="space-y-5 rounded-[1.25rem] bg-paper-2 p-5">
      <Toggle label={A.enabled} hint={A.enabledHint} checked={v.enabled} onChange={(enabled) => set({ enabled })} />
      <Toggle label={A.aiEnabled} hint={A.aiEnabledHint} checked={v.aiEnabled} onChange={(aiEnabled) => set({ aiEnabled })} />

      <p className={`flex gap-2 rounded-[0.875rem] px-4 py-3 text-small ${hasKey ? "bg-paper text-ink" : "bg-[color-mix(in_oklab,var(--danger),var(--paper)_88%)] text-ink"}`}>
        {hasKey ? <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" /> : <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />}
        {hasKey ? A.keyOk : A.keyMissing}
      </p>

      <div className="sm:max-w-sm">
        <NumberInput label={A.dailyLimit} hint={A.dailyLimitHint} value={v.dailyAiLimit} onChange={(n) => set({ dailyAiLimit: n ?? 0 })} min={0} max={5000} step={50} />
        <p className="mt-1.5 text-small text-ink-soft tabular">{fill(A.usage, { n: usage, limit: saved.dailyAiLimit })}</p>
      </div>

      <fieldset className="min-w-0">
        <legend className="font-medium">{A.models}</legend>
        <p className="mt-1 text-small text-ink-soft">{A.modelsHint}</p>
        <ol className="mt-3 space-y-2">
          {v.models.map((id, i) => {
            const info = AI_MODELS.find((m) => m.id === id);
            const test = tests[id];
            return (
              <li key={id} className="flex flex-wrap items-start gap-x-3 gap-y-2 rounded-[0.875rem] bg-paper px-4 py-3">
                <span className="tabular mt-0.5 w-5 text-small text-ink-soft">{i + 1}</span>
                <span className="min-w-[12rem] flex-1">
                  <span className="block font-medium">{info?.name ?? id}</span>
                  <span className="block text-small text-ink-soft [overflow-wrap:anywhere]">
                    <span className="break-all">{id}</span>
                    {info ? ` · ${A.reasoning[info.reasoning]}` : ""}
                    {info?.expires ? ` · ${fill(A.expires, { date: dateFmt(info.expires) })}` : ""}
                  </span>
                  {test ? (
                    <span className={`mt-1 flex items-center gap-1.5 text-small ${test.ok ? "text-brand" : "text-danger"}`}>
                      {test.ok ? <CheckCircle2 aria-hidden className="size-4" /> : <TriangleAlert aria-hidden className="size-4" />}
                      {test.ok ? fill(A.testOk, { s: (test.ms / 1000).toFixed(1) }) : fill(A.testFail, { reason: test.reason ?? "" })}
                    </span>
                  ) : null}
                </span>
                <span className="ml-auto flex gap-1">
                  <Button type="button" variant="ghost" size="icon-xs" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`${A.moveUp}: ${info?.name ?? id}`}>
                    <ArrowUp aria-hidden className="size-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-xs" disabled={i === v.models.length - 1} onClick={() => move(i, i + 1)} aria-label={`${A.moveDown}: ${info?.name ?? id}`}>
                    <ArrowDown aria-hidden className="size-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-xs" onClick={() => set({ models: v.models.filter((m) => m !== id) })} aria-label={`${A.remove}: ${info?.name ?? id}`} className="text-danger hover:text-danger">
                    <X aria-hidden className="size-4" />
                  </Button>
                </span>
              </li>
            );
          })}
        </ol>
        {available.length > 0 && v.models.length < 8 ? (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <div className="w-full sm:max-w-sm sm:flex-1">
              <SelectInput label={A.addModel} value={toAdd} onChange={setToAdd} options={[{ value: "", label: A.choose }, ...available.map((m) => ({ value: m.id, label: `${m.name} · ${A.reasoning[m.reasoning]}` }))]} />
            </div>
            <Button
              type="button"
              variant="light"
              disabled={!toAdd}
              onClick={() => {
                set({ models: [...v.models, toAdd] });
                setToAdd("");
              }}
              className="gap-1.5"
            >
              <Plus aria-hidden className="size-4" />
              {A.addModel}
            </Button>
          </div>
        ) : null}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="light"
          disabled={!hasKey || testing || v.models.length === 0}
          onClick={() =>
            startTest(async () => {
              setTestError(null);
              const r = await testAiModels({ models: v.models });
              if (r.ok) setTests(Object.fromEntries(r.results.map((x) => [x.model, x])));
              else setTestError(r.error === "noKey" ? A.noKey : r.error === "invalid" ? P.common.invalid : P.common.error);
            })
          }
          className="gap-1.5"
        >
          <FlaskConical aria-hidden className="size-4" />
          {testing ? A.testing : A.test}
        </Button>
        {!hasKey ? <span className="text-small text-ink-soft">{A.noKey}</span> : null}
        {testError ? (
          <span role="alert" className="text-small text-danger">
            {testError}
          </span>
        ) : null}
      </div>
      <p className="text-small text-ink-soft">{fill(A.listUpdated, { date: dateFmt(AI_MODELS_UPDATED) })}</p>

      <SaveBar
        dirty={JSON.stringify(v) !== JSON.stringify(saved)}
        pending={pending}
        message={msg}
        onSave={() =>
          start(async () => {
            const r = await saveAssistantSettings(v);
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
