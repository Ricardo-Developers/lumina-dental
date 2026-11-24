import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { addDays, toLocal } from "@/lib/time/opening";
import { computeAvailability, type DayAvailability } from "./availability";
import { loadAvailabilityContext } from "./data";

/** Etiqueta de caché de la disponibilidad: una reserva nueva la invalida. */
export const AVAILABILITY_TAG = "availability";

export type NextSlot = {
  locationSlug: string;
  locationName: string;
  /** Instante UTC (ISO). */
  start: string;
  /** Fecha local "YYYY-MM-DD" y hora local "HH:MM" de la clínica. */
  date: string;
  time: string;
};

/**
 * Primera hora libre de un servicio en cada sede (próximos 14 días).
 * Solo devuelve horas libres: ni citas ni pacientes salen de aquí.
 * Se guarda en caché un minuto; una reserva nueva la invalida al instante.
 */
export async function getNextSlots(serviceSlug: string): Promise<NextSlot[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag(AVAILABILITY_TAG);

  const db = createAdminClient();
  const now = new Date();
  const { data: locations, error } = await db.from("locations").select("slug, name").eq("active", true).order("sort_order");
  if (error) throw new Error(`No se pudo leer las sedes: ${error.message}`);

  const results = await Promise.all(
    (locations ?? []).map(async (loc) => {
      const today = toLocal(now, "America/Lima").date; // rango amplio; el motor recorta con la zona real
      const ctx = await loadAvailabilityContext(db, {
        serviceSlug,
        locationSlug: loc.slug,
        dentistSlug: null,
        from: addDays(today, -1),
        to: addDays(today, 14),
        now,
      });
      if (!ctx) return null;
      for (const day of computeAvailability(ctx.input)) {
        const first = day.slots[0];
        if (first) {
          return { locationSlug: loc.slug, locationName: loc.name, start: first.start, date: day.date, time: first.time } satisfies NextSlot;
        }
      }
      return null;
    }),
  );

  return results.filter((r): r is NextSlot => r !== null).sort((a, b) => a.start.localeCompare(b.start));
}

export type PublicDay = { date: string; slots: { start: string; time: string }[] };

/**
 * Horas libres de un tratamiento en una sede, con un especialista o con
 * cualquiera (null), entre dos fechas locales. Solo horas libres: nunca citas
 * ni datos de pacientes. Caché de pocos segundos; una reserva la invalida.
 */
export async function getAvailability(
  serviceSlug: string,
  locationSlug: string,
  dentistSlug: string | null,
  from: string,
  to: string,
): Promise<PublicDay[] | null> {
  "use cache";
  cacheLife({ stale: 15, revalidate: 30, expire: 120 });
  cacheTag(AVAILABILITY_TAG);
  const db = createAdminClient();
  const ctx = await loadAvailabilityContext(db, { serviceSlug, locationSlug, dentistSlug, from, to, now: new Date() });
  if (!ctx) return null;
  return computeAvailability(ctx.input).map((d: DayAvailability) => ({
    date: d.date,
    slots: d.slots.map((s) => ({ start: s.start, time: s.time })),
  }));
}
