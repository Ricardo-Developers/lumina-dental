import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PatientEditor } from "@/components/panel/patient-editor";
import { PanelHeader, StatusPill } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import type { AppointmentStatus } from "@/lib/booking/appointment";
import { getSiteShell } from "@/lib/content/site";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.patients.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function PatientPage({ params }: PageProps<"/panel/pacientes/[id]">) {
  const staff = await requireStaff();
  if (!CAN.managePatients(staff.role)) return <p>{P.common.forbidden}</p>;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [db, { settings }] = await Promise.all([createSessionClient(), getSiteShell()]);
  const { data: p } = await db
    .from("patients")
    .select("id, full_name, phone, email, birth_date, notes, appointments(id, code, starts_at, status, services(name), dentists(title, name), locations(name))")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();
  const appts = ((p.appointments ?? []) as unknown as { id: string; code: string; starts_at: string; status: AppointmentStatus; services: { name: string } | null; dentists: { title: string; name: string } | null; locations: { name: string } | null }[]).sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const when = (iso: string) => new Intl.DateTimeFormat(settings.locale, { dateStyle: "medium", timeStyle: "short", hourCycle: "h23", timeZone: settings.timezone }).format(new Date(iso));

  return (
    <div className="space-y-6">
      <Link href="/panel/pacientes" className="inline-flex min-h-11 items-center gap-2 text-small font-medium text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        {P.patients.title}
      </Link>
      <PanelHeader title={p.full_name} />
      <div className="grid gap-6 xl:grid-cols-12 xl:items-start">
        <div className="xl:col-span-6">
          <PatientEditor patient={{ id: p.id, full_name: p.full_name, phone: p.phone, email: p.email ?? "", birth_date: p.birth_date ?? "", notes: p.notes }} />
        </div>
        <section className="rounded-[1.25rem] bg-paper-2 p-5 xl:col-span-6">
          <h2 className="text-[1.25rem]">{P.patients.appointments}</h2>
          {appts.length === 0 ? (
            <p className="mt-2 text-small text-ink-soft">{P.patients.noAppointments}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {appts.map((a) => (
                <li key={a.id}>
                  <Link href={`/panel/citas/${a.id}`} className="flex items-center justify-between gap-3 rounded-[0.875rem] bg-paper px-4 py-3 hover:bg-paper-3">
                    <span className="min-w-0">
                      <span className="block font-medium">{when(a.starts_at)}</span>
                      <span className="block truncate text-small text-ink-soft">
                        {a.services?.name} · {a.dentists ? `${a.dentists.title} ${a.dentists.name}` : ""} · {a.locations?.name}
                      </span>
                    </span>
                    <StatusPill status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
