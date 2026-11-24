import "server-only";
import type { AppointmentStatus } from "@/lib/booking/appointment";
import { zonedToUtc } from "@/lib/booking/zoned-time";
import { createSessionClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/time/opening";

export type ApptFilters = {
  from: string; // fecha local, incluida
  to: string; // fecha local, incluida
  location?: string; // id
  dentist?: string; // id
  status?: AppointmentStatus | "active";
  q?: string;
};

export type ApptRow = {
  id: string;
  code: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  source: string;
  patientId: string;
  patient: string;
  phone: string;
  serviceId: string;
  service: string;
  dentistId: string;
  dentist: string;
  locationId: string;
  location: string;
};

const SELECT =
  "id, code, starts_at, ends_at, status, source, patient_id, service_id, dentist_id, location_id, patients!inner(full_name, phone, phone_normalized), services(name), dentists(title, name), locations(name)";

type Raw = {
  id: string;
  code: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  source: string;
  patient_id: string;
  service_id: string;
  dentist_id: string;
  location_id: string;
  patients: { full_name: string; phone: string } | null;
  services: { name: string } | null;
  dentists: { title: string; name: string } | null;
  locations: { name: string } | null;
};

const toRow = (r: Raw): ApptRow => ({
  id: r.id,
  code: r.code,
  startsAt: r.starts_at,
  endsAt: r.ends_at,
  status: r.status,
  source: r.source,
  patientId: r.patient_id,
  patient: r.patients?.full_name ?? "",
  phone: r.patients?.phone ?? "",
  serviceId: r.service_id,
  service: r.services?.name ?? "",
  dentistId: r.dentist_id,
  dentist: r.dentists ? `${r.dentists.title} ${r.dentists.name}`.trim() : "",
  locationId: r.location_id,
  location: r.locations?.name ?? "",
});

/** Citas con filtros (la base limita lo que cada rol puede ver). Máximo 1000 por consulta. */
export async function listAppointments(f: ApptFilters, timezone: string): Promise<ApptRow[]> {
  const db = await createSessionClient();
  let q = db
    .from("appointments")
    .select(SELECT)
    .gte("starts_at", zonedToUtc(f.from, "00:00", timezone).toISOString())
    .lt("starts_at", zonedToUtc(addDays(f.to, 1), "00:00", timezone).toISOString())
    .order("starts_at")
    .limit(1000);
  if (f.location) q = q.eq("location_id", f.location);
  if (f.dentist) q = q.eq("dentist_id", f.dentist);
  if (f.status === "active") q = q.in("status", ["pending", "confirmed"]);
  else if (f.status) q = q.eq("status", f.status);
  const term = f.q?.trim();
  if (term) {
    const digits = term.replace(/\D/g, "");
    const safe = term.replace(/[%,()]/g, " ");
    if (/^LUM-/i.test(term)) q = q.ilike("code", `${safe.toUpperCase()}%`);
    else if (digits.length >= 4) q = q.ilike("patients.phone_normalized", `%${digits}%`);
    else q = q.ilike("patients.full_name", `%${safe}%`);
  }
  const { data, error } = await q;
  if (error) throw new Error(`No se pudo leer las citas: ${error.message}`);
  return ((data ?? []) as unknown as Raw[]).map(toRow);
}

export type ApptDetail = ApptRow & {
  email: string | null;
  patientNotes: string;
  internalNotes: string;
  cancelReason: string;
  createdAt: string;
  serviceDuration: number;
};

export async function getAppointmentDetail(id: string): Promise<ApptDetail | null> {
  const db = await createSessionClient();
  const { data } = await db
    .from("appointments")
    .select(
      "id, code, starts_at, ends_at, status, source, patient_id, service_id, dentist_id, location_id, patients(full_name, phone, email), services(name, duration_minutes), dentists(title, name), locations(name), patient_notes, internal_notes, cancel_reason, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const r = data as unknown as Raw & {
    patients: { full_name: string; phone: string; email: string | null } | null;
    services: { name: string; duration_minutes: number } | null;
    patient_notes: string;
    internal_notes: string;
    cancel_reason: string;
    created_at: string;
  };
  return {
    ...toRow(r),
    email: r.patients?.email ?? null,
    patientNotes: r.patient_notes,
    internalNotes: r.internal_notes,
    cancelReason: r.cancel_reason,
    createdAt: r.created_at,
    serviceDuration: r.services?.duration_minutes ?? 30,
  };
}

/** Opciones para filtros y formularios: sedes, especialistas y tratamientos activos. */
export async function getApptOptions() {
  const db = await createSessionClient();
  const [locations, dentists, services, hours, schedules] = await Promise.all([
    db.from("locations").select("id, slug, name").eq("active", true).order("sort_order"),
    db.from("dentists").select("id, slug, title, name").eq("active", true).order("sort_order"),
    db.from("services").select("id, slug, name, duration_minutes").eq("active", true).order("sort_order"),
    db.from("location_hours").select("location_id, weekday, start_time, end_time"),
    db.from("dentist_schedules").select("dentist_id, location_id, weekday, start_time, end_time"),
  ]);
  return {
    locations: locations.data ?? [],
    dentists: (dentists.data ?? []).map((d) => ({ id: d.id as string, slug: d.slug as string, name: `${d.title} ${d.name}`.trim() })),
    services: services.data ?? [],
    hours: hours.data ?? [],
    schedules: schedules.data ?? [],
  };
}
