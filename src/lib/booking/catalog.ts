import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { SITE_TAG } from "@/lib/content/site";
import { createPublicClient } from "@/lib/supabase/public";

export type BookableService = {
  slug: string;
  name: string;
  summary: string;
  categorySlug: string;
  durationMinutes: number;
  priceFrom: number | null;
};

export type BookableDentist = {
  slug: string;
  name: string;
  title: string;
  specialty: string;
  photoPath: string | null;
  /** Tratamientos que realiza (slugs). */
  services: string[];
  /** Sedes donde atiende (slugs). */
  locations: string[];
};

export type BookingCatalog = {
  services: BookableService[];
  dentists: BookableDentist[];
  rules: { timezone: string; maxAdvanceDays: number; cancelWindowHours: number };
};

/**
 * Lo que el asistente de reserva necesita para elegir: tratamientos que se
 * reservan en línea y quién atiende cada uno en cada sede. Nada de citas ni
 * pacientes: las horas libres se piden aparte.
 */
export async function getBookingCatalog(): Promise<BookingCatalog> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG, "services", "dentists", "booking");
  const db = createPublicClient();
  const [services, dentists, settings] = await Promise.all([
    db
      .from("services")
      .select("slug, name, summary, duration_minutes, price_from, sort_order, service_categories(slug)")
      .eq("active", true)
      .eq("bookable", true)
      .order("sort_order"),
    db
      .from("dentists")
      .select("slug, name, title, specialty, photo_path, sort_order, dentist_services(services(slug, active, bookable)), dentist_schedules(locations(slug, active))")
      .eq("active", true)
      .eq("accepts_online_booking", true)
      .order("sort_order"),
    db.from("booking_settings").select("timezone, max_advance_days, cancel_window_hours").eq("id", 1).single(),
  ]);
  for (const r of [services, dentists, settings]) if (r.error) throw new Error(`No se pudo leer el catálogo de reservas: ${r.error.message}`);

  return {
    services: services.data!.map((s) => ({
      slug: s.slug,
      name: s.name,
      summary: s.summary,
      categorySlug: (s.service_categories as unknown as { slug: string } | null)?.slug ?? "",
      durationMinutes: s.duration_minutes,
      priceFrom: s.price_from === null ? null : Number(s.price_from),
    })),
    dentists: dentists.data!.map((d) => {
      const ds = (d.dentist_services ?? []) as unknown as { services: { slug: string; active: boolean; bookable: boolean } | null }[];
      const sch = (d.dentist_schedules ?? []) as unknown as { locations: { slug: string; active: boolean } | null }[];
      return {
        slug: d.slug,
        name: d.name,
        title: d.title,
        specialty: d.specialty,
        photoPath: d.photo_path,
        services: ds.flatMap((r) => (r.services?.active && r.services.bookable ? [r.services.slug] : [])),
        locations: [...new Set(sch.flatMap((r) => (r.locations?.active ? [r.locations.slug] : [])))],
      };
    }),
    rules: {
      timezone: settings.data!.timezone,
      maxAdvanceDays: settings.data!.max_advance_days,
      cancelWindowHours: settings.data!.cancel_window_hours,
    },
  };
}
