import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { toLocal } from "@/lib/time/opening";
import { seedSettings } from "@/seed/site";
import { withDefaults } from "./defaults";
import { readTheme } from "./theme";
import type { Closure, LocationSummary, SiteSettings, SiteShell, Weekday, WeeklyHours } from "./types";

/** Etiqueta de caché del contenido global: el panel la invalida al guardar. */
export const SITE_TAG = "site";

/** Año actual para el pie. Se guarda en caché un día (no cambia más seguido). */
export async function getCurrentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

const emptyWeek = (): WeeklyHours => ({ 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] });

/**
 * Contenido que comparten todas las páginas públicas (cabecera, pie, barra
 * móvil). Se lee de Supabase con la clave pública (solo contenido publicado,
 * nunca citas ni pacientes) y se guarda en caché hasta que el panel guarde
 * un cambio (revalidateTag(SITE_TAG)) o pase una hora.
 */
export async function getSiteShell(): Promise<SiteShell> {
  // El respaldo se aplica fuera de la caché: aunque quede guardada una copia
  // anterior a un dato nuevo, la página nunca recibe una clave vacía.
  const shell = await readSiteShell();
  return { ...shell, settings: withDefaults(seedSettings, shell.settings) };
}

async function readSiteShell(): Promise<SiteShell> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG);

  const db = createPublicClient();
  const [settings, booking, categories, services, locations, closures] = await Promise.all([
    db.from("site_settings").select("data, theme").eq("id", 1).single(),
    db.from("booking_settings").select("timezone").eq("id", 1).single(),
    db.from("service_categories").select("slug, name, sort_order").order("sort_order"),
    db
      .from("services")
      .select("slug, name, summary, duration_minutes, price_from, sort_order, service_categories(slug)")
      .order("sort_order"),
    db
      .from("locations")
      .select("id, slug, name, district, address, reference, phone, phone_display, lat, lng, image_path, sort_order, location_hours(weekday, start_time, end_time)")
      .order("sort_order"),
    // Cierres de sede y feriados vigentes (el público no ve vacaciones de personas)
    db
      .from("time_blocks")
      .select("location_id, starts_at, ends_at, reason")
      .is("dentist_id", null)
      .gt("ends_at", new Date(Date.now() - 86_400_000).toISOString()),
  ]);

  for (const r of [settings, booking, categories, services, locations, closures]) {
    if (r.error) throw new Error(`No se pudo leer el contenido del sitio: ${r.error.message}`);
  }

  const timezone: string = booking.data!.timezone;
  const data = settings.data!.data as Omit<SiteSettings, "timezone">;

  const toClosure = (b: { starts_at: string; ends_at: string; reason: string }): Closure => ({
    from: toLocal(new Date(b.starts_at), timezone).date,
    to: toLocal(new Date(new Date(b.ends_at).getTime() - 1), timezone).date,
    reason: b.reason,
  });

  const locs: LocationSummary[] = (locations.data ?? []).map((l) => {
    const hours = emptyWeek();
    for (const h of l.location_hours ?? []) {
      hours[h.weekday as Weekday].push({ start: String(h.start_time).slice(0, 5), end: String(h.end_time).slice(0, 5) });
    }
    return {
      slug: l.slug,
      name: l.name,
      district: l.district,
      address: l.address,
      reference: l.reference,
      phone: l.phone,
      phoneDisplay: l.phone_display,
      lat: l.lat,
      lng: l.lng,
      imagePath: l.image_path,
      hours,
      closures: (closures.data ?? []).filter((c) => c.location_id === null || c.location_id === l.id).map(toClosure),
      order: l.sort_order,
    };
  });

  return {
    settings: { ...data, timezone },
    theme: readTheme(settings.data!.theme),
    categories: (categories.data ?? []).map((c) => ({ slug: c.slug, name: c.name, order: c.sort_order })),
    services: (services.data ?? []).map((s) => ({
      slug: s.slug,
      name: s.name,
      categorySlug: (s.service_categories as unknown as { slug: string } | null)?.slug ?? "",
      summary: s.summary,
      durationMinutes: s.duration_minutes,
      priceFrom: s.price_from === null ? null : Number(s.price_from),
      order: s.sort_order,
    })),
    locations: locs,
  };
}
