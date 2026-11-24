import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BlocksManager, LocationEditor, type LocationForm } from "@/components/panel/clinic-editors";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getSiteShell } from "@/lib/content/site";
import { toBlockRows } from "@/lib/panel/blocks";
import { getImageOptions } from "@/lib/panel/media";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.clinic.locations.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function LocationEditPage({ params }: PageProps<"/panel/sedes/[id]">) {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return <p>{P.common.forbidden}</p>;
  const { id } = await params;
  const isNew = id === "nuevo";
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [db, { settings }, images] = await Promise.all([createSessionClient(), getSiteShell(), getImageOptions()]);
  const [loc, blocks] = await Promise.all([
    isNew ? Promise.resolve({ data: null }) : db.from("locations").select("*, location_hours(weekday, start_time, end_time)").eq("id", id).maybeSingle(),
    isNew ? Promise.resolve({ data: [] }) : db.from("time_blocks").select("id, starts_at, ends_at, reason, kind").eq("location_id", id).is("dentist_id", null).gte("ends_at", new Date().toISOString()),
  ]);
  if (!isNew && !loc.data) notFound();
  const l = loc.data as Record<string, unknown> | null;
  const initial: LocationForm = l
    ? {
        id: l.id as string,
        name: l.name as string,
        slug: l.slug as string,
        district: l.district as string,
        address: l.address as string,
        reference: l.reference as string,
        phone: l.phone as string,
        phone_display: l.phone_display as string,
        lat: Number(l.lat ?? 0),
        lng: Number(l.lng ?? 0),
        image_path: (l.image_path as string | null) ?? null,
        active: l.active as boolean,
        sort_order: l.sort_order as number,
        hours: ((l.location_hours as { weekday: number; start_time: string; end_time: string }[]) ?? []).map((h) => ({ weekday: h.weekday, start: h.start_time.slice(0, 5), end: h.end_time.slice(0, 5) })),
      }
    : { id: null, name: "", slug: "", district: "", address: "", reference: "", phone: "", phone_display: "", lat: -12.12, lng: -77.03, image_path: null, active: false, sort_order: 99, hours: [] };

  return (
    <div className="space-y-6">
      <Link href="/panel/sedes" className="inline-flex min-h-11 items-center gap-2 text-small font-medium text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        {P.clinic.locations.title}
      </Link>
      <PanelHeader title={isNew ? P.clinic.locations.new : initial.name} />
      <LocationEditor key={initial.id ?? "nuevo"} initial={initial} images={images} weekdays={settings.labels.weekdays} />
      {!isNew ? (
        <BlocksManager title={P.clinic.fields.closures} rows={toBlockRows((blocks.data ?? []) as Parameters<typeof toBlockRows>[0], settings.timezone)} kind="closure" locationId={id} timezone={settings.timezone} locale={settings.locale} />
      ) : null}
    </div>
  );
}
