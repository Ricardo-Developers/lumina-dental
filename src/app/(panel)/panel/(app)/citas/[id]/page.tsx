import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle, Phone } from "lucide-react";
import { AppointmentDetailActions } from "@/components/panel/citas/appointment-detail";
import { PanelHeader, StatusPill } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { telHref, whatsappHref } from "@/lib/content/format";
import { getSiteShell } from "@/lib/content/site";
import { getApptOptions, getAppointmentDetail } from "@/lib/panel/appointments";
import { P } from "@/lib/panel/strings";
import { siteUrl } from "@/lib/seo";
import { createSessionClient } from "@/lib/supabase/server";
import { toLocal } from "@/lib/time/opening";

export const metadata: Metadata = { title: P.appts.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

/** Ficha de una cita. */
export default async function AppointmentDetailPage({ params }: PageProps<"/panel/citas/[id]">) {
  const staff = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [a, { settings }, options] = await Promise.all([getAppointmentDetail(id), getSiteShell(), getApptOptions()]);
  if (!a) notFound();

  const tz = settings.timezone;
  const start = toLocal(new Date(a.startsAt), tz);
  const end = toLocal(new Date(a.endsAt), tz);
  const hh = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const day = new Intl.DateTimeFormat(settings.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: tz }).format(new Date(a.startsAt));

  // Historial de cambios (solo dueño y administración pueden leerlo)
  let history: { action: string; created_at: string; details: { by?: string } }[] = [];
  if (CAN.viewActivity(staff.role)) {
    const db = await createSessionClient();
    const { data } = await db.from("activity_log").select("action, created_at, details").eq("entity", "appointment").eq("entity_id", id).order("created_at", { ascending: false }).limit(20);
    history = (data ?? []) as typeof history;
  }
  const actionLabel = (action: string) => {
    const k = action.split(".")[1] ?? action;
    return k in P.status ? P.status[k as keyof typeof P.status] : ({ moved: P.appts.detail.reschedule, notes: P.appts.detail.internalNotes, link: P.appts.detail.link, created: P.appts.new } as Record<string, string>)[k] ?? action;
  };

  const rows: [string, React.ReactNode][] = [
    [P.appts.detail.when, <span key="w" className="block first-letter:uppercase">{`${day}, ${hh(start.minutes)} ${settings.labels.rangeSeparator} ${hh(end.minutes)}`}</span>],
    [P.appts.detail.service, a.service],
    [P.appts.detail.dentist, a.dentist],
    [P.appts.detail.location, a.location],
    [P.appts.detail.code, <span key="c" className="tabular">{a.code}</span>],
    [P.appts.detail.source, P.source[a.source as keyof typeof P.source] ?? a.source],
  ];

  return (
    <div className="space-y-6">
      <Link href="/panel/citas" className="inline-flex min-h-11 items-center gap-2 text-small font-medium text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        {P.appts.detail.back}
      </Link>
      <PanelHeader title={a.patient} actions={<StatusPill status={a.status} />} />

      <div className="grid gap-6 xl:grid-cols-12 xl:items-start">
        <div className="space-y-6 xl:col-span-7">
          <section className="rounded-[1.25rem] bg-paper-2 p-5">
            <dl className="grid gap-4 sm:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-small text-ink-soft">{k}</dt>
                  <dd className="mt-0.5 font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            {a.patientNotes ? (
              <div className="mt-5 rounded-[0.875rem] bg-paper p-4">
                <p className="text-small text-ink-soft">{P.appts.detail.patientNotes}</p>
                <p className="mt-1 whitespace-pre-line">{a.patientNotes}</p>
              </div>
            ) : null}
            {a.cancelReason ? (
              <p className="mt-4 text-small text-ink-soft">
                {P.appts.detail.cancelReason}: {a.cancelReason}
              </p>
            ) : null}
          </section>

          <AppointmentDetailActions
            id={a.id}
            code={a.code}
            status={a.status}
            notes={a.internalNotes}
            patientFirstName={a.patient.split(" ")[0] ?? a.patient}
            phone={a.phone}
            localDate={start.date}
            localTime={hh(start.minutes)}
            dentistId={a.dentistId}
            dentists={options.dentists}
            timezone={tz}
            clinic={settings.name}
            siteUrl={siteUrl()}
            canManage={CAN.manageAppointments(staff.role)}
          />
        </div>

        <aside className="space-y-6 xl:col-span-5">
          <section className="rounded-[1.25rem] bg-paper-2 p-5">
            <h2 className="text-[1.25rem]">{P.appts.detail.patient}</h2>
            <dl className="mt-3 space-y-3">
              <div>
                <dt className="text-small text-ink-soft">{P.appts.detail.phone}</dt>
                <dd className="tabular font-medium">{a.phone}</dd>
              </div>
              {a.email ? (
                <div>
                  <dt className="text-small text-ink-soft">{P.appts.detail.email}</dt>
                  <dd className="font-medium break-all">{a.email}</dd>
                </div>
              ) : null}
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={telHref(a.phone)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-paper px-4 text-small font-medium hover:bg-paper-3">
                <Phone aria-hidden className="size-4" />
                {a.phone}
              </a>
              <a href={whatsappHref(a.phone, "")} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-paper px-4 text-small font-medium hover:bg-paper-3">
                <MessageCircle aria-hidden className="size-4" />
                {P.appts.detail.whatsappPatient}
              </a>
            </div>
          </section>

          {CAN.viewActivity(staff.role) ? (
            <section className="rounded-[1.25rem] bg-paper-2 p-5">
              <h2 className="text-[1.25rem]">{P.appts.detail.history}</h2>
              {history.length === 0 ? (
                <p className="mt-2 text-small text-ink-soft">{P.appts.detail.noHistory}</p>
              ) : (
                <ol className="mt-3 space-y-2">
                  {history.map((h) => (
                    <li key={h.created_at + h.action} className="text-small">
                      <span className="font-medium">{actionLabel(h.action)}</span>
                      <span className="block text-ink-soft">
                        {new Intl.DateTimeFormat(settings.locale, { dateStyle: "medium", timeStyle: "short", timeZone: tz }).format(new Date(h.created_at))}
                        {h.details?.by ? ` · ${h.details.by}` : ""}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
