import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BlocksManager, DentistEditor, type DentistForm } from "@/components/panel/clinic-editors";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getSiteShell } from "@/lib/content/site";
import { toBlockRows } from "@/lib/panel/blocks";
import { getImageOptions } from "@/lib/panel/media";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.clinic.dentists.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function DentistEditPage({ params }: PageProps<"/panel/especialistas/[id]">) {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return <p>{P.common.forbidden}</p>;
  const { id } = await params;
  const isNew = id === "nuevo";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [db, { settings }, images] = await Promise.all([createSessionClient(), getSiteShell(), getImageOptions()]);
  const [services, locations, dentist, blocks] = await Promise.all([
    db.from("services").select("id, name").order("sort_order"),
    db.from("locations").select("id, name").order("sort_order"),
    isNew ? Promise.resolve({ data: null }) : db.from("dentists").select("*, dentist_services(service_id), dentist_schedules(location_id, weekday, start_time, end_time)").eq("id", id).maybeSingle(),
    isNew ? Promise.resolve({ data: [] }) : db.from("time_blocks").select("id, starts_at, ends_at, reason, kind").eq("dentist_id", id).gte("ends_at", new Date().toISOString()),
  ]);
  if (!isNew && !dentist.data) notFound();
  const d = dentist.data as Record<string, unknown> | null;

  const initial: DentistForm = d
    ? {
        id: d.id as string,
        name: d.name as string,
        slug: d.slug as string,
        title: d.title as string,
        specialty: d.specialty as string,
        license: d.license as string,
        bio: d.bio as string,
        photo_path: (d.photo_path as string | null) ?? null,
        languages: (d.languages as string[]) ?? [],
        active: d.active as boolean,
        accepts_online_booking: d.accepts_online_booking as boolean,
        sort_order: d.sort_order as number,
        services: ((d.dentist_services as { service_id: string }[]) ?? []).map((s) => s.service_id),
        schedules: ((d.dentist_schedules as { location_id: string; weekday: number; start_time: string; end_time: string }[]) ?? []).map((s) => ({
          location_id: s.location_id,
          weekday: s.weekday,
          start: s.start_time.slice(0, 5),
          end: s.end_time.slice(0, 5),
        })),
      }
    : { id: null, name: "", slug: "", title: "Dra.", specialty: "", license: "", bio: "", photo_path: null, languages: ["Español"], active: false, accepts_online_booking: true, sort_order: 99, services: [], schedules: [] };

  return (
    <div className="space-y-6">
      <Link href="/panel/especialistas" className="inline-flex min-h-11 items-center gap-2 text-small font-medium text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        {P.clinic.dentists.title}
      </Link>
      <PanelHeader title={isNew ? P.clinic.dentists.new : `${initial.title} ${initial.name}`} />
      <DentistEditor key={initial.id ?? "nuevo"} initial={initial} services={services.data ?? []} locations={locations.data ?? []} images={images} weekdays={settings.labels.weekdays} />
      {!isNew ? (
        <BlocksManager title={P.clinic.fields.vacations} rows={toBlockRows((blocks.data ?? []) as Parameters<typeof toBlockRows>[0], settings.timezone)} kind="vacation" dentistId={id} timezone={settings.timezone} locale={settings.locale} />
      ) : null}
    </div>
  );
}
