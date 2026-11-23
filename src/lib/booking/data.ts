import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays } from "@/lib/time/opening";
import type { AvailabilityInput, TimeWindow } from "./availability";
import { zonedToUtc } from "./zoned-time";

const hhmm = (t: string) => t.slice(0, 5); // "09:00:00" -> "09:00"

export type AvailabilityQuery = {
  serviceSlug: string;
  locationSlug: string;
  /** null = cualquier dentista disponible */
  dentistSlug: string | null;
  from: string;
  to: string;
  now: Date;
};

export type AvailabilityContext = {
  input: AvailabilityInput;
  serviceId: string;
  locationId: string;
  dentists: { id: string; slug: string; name: string }[];
};

/**
 * Reúne de la base todo lo que necesita el motor. Usa el cliente con clave
 * secreta (servidor): lee horas ocupadas SIN datos de pacientes, a través de
 * get_busy_intervals.
 */
export async function loadAvailabilityContext(db: SupabaseClient, q: AvailabilityQuery): Promise<AvailabilityContext | null> {
  const [{ data: settings }, { data: service }, { data: location }] = await Promise.all([
    db.from("booking_settings").select("*").eq("id", 1).single(),
    db.from("services").select("id, duration_minutes, buffer_before_minutes, buffer_after_minutes").eq("slug", q.serviceSlug).eq("active", true).eq("bookable", true).maybeSingle(),
    db.from("locations").select("id").eq("slug", q.locationSlug).eq("active", true).maybeSingle(),
  ]);
  if (!settings || !service || !location) return null;

  let dentistQuery = db
    .from("dentists")
    .select("id, slug, name, title, dentist_services!inner(service_id), dentist_schedules(location_id, weekday, start_time, end_time)")
    .eq("active", true)
    .eq("accepts_online_booking", true)
    .eq("dentist_services.service_id", service.id)
    .order("sort_order");
  if (q.dentistSlug) dentistQuery = dentistQuery.eq("slug", q.dentistSlug);
  const { data: dentists, error: dErr } = await dentistQuery;
  if (dErr) throw new Error(dErr.message);

  const tz: string = settings.timezone;
  const rangeStart = zonedToUtc(q.from, "00:00", tz);
  const rangeEnd = zonedToUtc(addDays(q.to, 1), "00:00", tz);
  const dentistIds = (dentists ?? []).map((d) => d.id as string);

  const [{ data: hours }, { data: blocks }, { data: busy, error: bErr }] = await Promise.all([
    db.from("location_hours").select("weekday, start_time, end_time").eq("location_id", location.id),
    db
      .from("time_blocks")
      .select("dentist_id, location_id, starts_at, ends_at")
      .lt("starts_at", rangeEnd.toISOString())
      .gt("ends_at", rangeStart.toISOString()),
    dentistIds.length
      ? db.rpc("get_busy_intervals", { p_from: rangeStart.toISOString(), p_to: rangeEnd.toISOString(), p_dentist_ids: dentistIds })
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (bErr) throw new Error(bErr.message);

  const locationHours: Record<number, TimeWindow[]> = {};
  for (const h of hours ?? []) {
    (locationHours[h.weekday] ??= []).push({ start: hhmm(h.start_time), end: hhmm(h.end_time) });
  }

  return {
    serviceId: service.id,
    locationId: location.id,
    dentists: (dentists ?? []).map((d) => ({ id: d.id, slug: d.slug, name: `${d.title} ${d.name}`.trim() })),
    input: {
      timezone: tz,
      now: q.now,
      rules: {
        slotStepMinutes: settings.slot_step_minutes,
        minNoticeMinutes: settings.min_notice_minutes,
        maxAdvanceDays: settings.max_advance_days,
      },
      service: {
        durationMinutes: service.duration_minutes,
        bufferBeforeMinutes: service.buffer_before_minutes,
        bufferAfterMinutes: service.buffer_after_minutes,
      },
      locationId: location.id,
      locationHours,
      dentists: (dentists ?? []).map((d) => ({
        id: d.id,
        schedules: (d.dentist_schedules ?? []).map((s: { location_id: string; weekday: number; start_time: string; end_time: string }) => ({
          locationId: s.location_id,
          weekday: s.weekday,
          start: hhmm(s.start_time),
          end: hhmm(s.end_time),
        })),
      })),
      blocks: (blocks ?? []).map((b) => ({
        dentistId: b.dentist_id,
        locationId: b.location_id,
        start: new Date(b.starts_at),
        end: new Date(b.ends_at),
      })),
      busy: ((busy ?? []) as { dentist_id: string; starts_at: string; ends_at: string }[]).map((b) => ({
        dentistId: b.dentist_id,
        start: new Date(b.starts_at),
        end: new Date(b.ends_at),
      })),
      from: q.from,
      to: q.to,
    },
  };
}
