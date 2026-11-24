/**
 * Carga los datos de ejemplo en tu proyecto de Supabase usando la clave
 * secreta de .env.local (los mismos datos que supabase/seed.sql).
 *
 *   npm run db:seed
 *
 * Solo actúa si la base está vacía: nunca pisa lo editado desde el panel.
 */
import { createClient } from "@supabase/supabase-js";
import { zonedToUtc } from "../src/lib/booking/zoned-time";
import { addDays } from "../src/lib/time/opening";
import { seedFaqs, seedTestimonials } from "../src/seed/content";
import { seedPages } from "../src/seed/pages";
import { seedPosts } from "../src/seed/posts";
import { seedServiceDetails } from "../src/seed/service-details";
import { seedCategories, seedLocations, seedServices, seedSettings } from "../src/seed/site";
import { seedDentists, seedServiceBuffers } from "../src/seed/team";
import { loadEnv } from "./env";

loadEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY en .env.local");
  process.exit(1);
}
const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

/** Ejecuta una consulta y lanza un error legible si falla. */
async function must<T>(label: string, p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw new Error(`${label}: ${error.message}`);
  return (data ?? []) as NonNullable<T>;
}

/** Agrega a `target` las claves que falten de `defaults` (sin pisar lo existente). */
function mergeMissing(defaults: unknown, target: unknown): unknown {
  if (Array.isArray(defaults) || typeof defaults !== "object" || defaults === null) return target === undefined ? defaults : target;
  const t = (typeof target === "object" && target !== null && !Array.isArray(target) ? target : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...t };
  for (const [k, v] of Object.entries(defaults)) out[k] = mergeMissing(v, t[k]);
  return out;
}

/**
 * Actualización segura de una base que ya tiene datos: agrega etiquetas y
 * páginas nuevas de la semilla, sin tocar nada de lo que ya existe.
 */
async function upgrade() {
  const { timezone, ...settingsData } = seedSettings;
  void timezone;
  const current = await must("leer ajustes", db.from("site_settings").select("data").eq("id", 1).single());
  const merged = mergeMissing(settingsData, current.data);
  if (JSON.stringify(merged) !== JSON.stringify(current.data)) {
    await must("completar ajustes", db.from("site_settings").update({ data: merged }).eq("id", 1));
    console.log("✓ Ajustes del sitio: se agregaron textos nuevos (lo existente no se tocó).");
  }
  const pages = await must("leer páginas", db.from("pages").select("slug"));
  const have = new Set(pages.map((p: { slug: string }) => p.slug));
  const missing = seedPages.filter((p) => !have.has(p.slug));
  if (missing.length) {
    await must("páginas", db.from("pages").insert(missing));
    console.log(`✓ Páginas agregadas: ${missing.map((p) => p.slug).join(", ")}.`);
  }

  // Tratamientos sin descripción: se completa el detalle de la semilla
  const services = await must("leer servicios", db.from("services").select("slug, description, image_path"));
  let filled = 0;
  for (const s of services as { slug: string; description: string; image_path: string | null }[]) {
    const d = seedServiceDetails[s.slug];
    if (!d || s.description.trim() !== "") continue;
    await must(
      `detalle de ${s.slug}`,
      db
        .from("services")
        .update({ description: d.description, details: d.details, price_note: d.priceNote, image_path: s.image_path ?? d.imagePath })
        .eq("slug", s.slug),
    );
    filled++;
  }
  if (filled) console.log(`✓ Detalle agregado a ${filled} tratamientos.`);

  // Artículos de ejemplo solo si el blog está vacío
  const posts = await must("leer artículos", db.from("posts").select("id").limit(1));
  if (posts.length === 0) {
    const dentists = await must("leer equipo", db.from("dentists").select("id, slug"));
    await insertPosts(Object.fromEntries((dentists as { id: string; slug: string }[]).map((d) => [d.slug, d.id])));
  }
}

async function insertPosts(dentistId: Record<string, string>) {
  await must(
    "artículos",
    db.from("posts").insert(
      seedPosts.map((p) => ({
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        body: p.body,
        cover_path: p.coverPath,
        author_dentist_id: dentistId[p.author] ?? null,
        status: "published",
        published_at: p.publishedAt,
      })),
    ),
  );
  console.log(`✓ ${seedPosts.length} artículos de ejemplo agregados.`);
}

async function main() {
  const existing = await must("leer ajustes", db.from("site_settings").select("id"));
  if (existing.length > 0) {
    console.log("La base ya tiene datos: solo se agrega lo que falte.");
    await upgrade();
    return;
  }

  const { timezone, ...settingsData } = seedSettings;
  await must("ajustes del sitio", db.from("site_settings").insert({ id: 1, data: settingsData, theme: {} }));
  await must(
    "reglas de reserva",
    db.from("booking_settings").insert({
      id: 1,
      timezone,
      slot_step_minutes: 15,
      min_notice_minutes: 120,
      max_advance_days: 60,
      max_future_per_phone: 2,
      cancel_window_hours: 24,
      auto_confirm: true,
    }),
  );

  const categories = await must(
    "categorías",
    db.from("service_categories").insert(seedCategories.map((c) => ({ slug: c.slug, name: c.name, sort_order: c.order }))).select("id, slug"),
  );
  const catId = Object.fromEntries(categories.map((c) => [c.slug, c.id]));

  const services = await must(
    "servicios",
    db
      .from("services")
      .insert(
        seedServices.map((s) => {
          const b = seedServiceBuffers[s.slug] ?? { before: 0, after: 10 };
          return {
            slug: s.slug,
            category_id: catId[s.categorySlug],
            name: s.name,
            summary: s.summary,
            description: seedServiceDetails[s.slug]?.description ?? "",
            details: seedServiceDetails[s.slug]?.details ?? {},
            price_note: seedServiceDetails[s.slug]?.priceNote ?? "",
            image_path: seedServiceDetails[s.slug]?.imagePath ?? null,
            duration_minutes: s.durationMinutes,
            buffer_before_minutes: b.before,
            buffer_after_minutes: b.after,
            price_from: s.priceFrom,
            sort_order: s.order,
          };
        }),
      )
      .select("id, slug"),
  );
  const serviceId = Object.fromEntries(services.map((s) => [s.slug, s.id]));

  const locations = await must(
    "sedes",
    db
      .from("locations")
      .insert(
        seedLocations.map((l) => ({
          slug: l.slug,
          name: l.name,
          district: l.district,
          address: l.address,
          reference: l.reference,
          phone: l.phone,
          phone_display: l.phoneDisplay,
          lat: l.lat,
          lng: l.lng,
          image_path: l.imagePath,
          sort_order: l.order,
        })),
      )
      .select("id, slug"),
  );
  const locId = Object.fromEntries(locations.map((l) => [l.slug, l.id]));

  await must(
    "horario de sedes",
    db.from("location_hours").insert(
      seedLocations.flatMap((l) =>
        Object.entries(l.hours).flatMap(([weekday, ranges]) =>
          ranges.map((r) => ({ location_id: locId[l.slug], weekday: Number(weekday), start_time: r.start, end_time: r.end })),
        ),
      ),
    ),
  );

  const holidays = new Map<string, string>();
  for (const l of seedLocations) for (const c of l.closures) holidays.set(`${c.from}|${c.to}`, c.reason);
  await must(
    "feriados",
    db.from("time_blocks").insert(
      [...holidays].map(([key, reason]) => {
        const [from, to] = key.split("|") as [string, string];
        return {
          kind: "holiday",
          reason,
          starts_at: zonedToUtc(from, "00:00", timezone).toISOString(),
          ends_at: zonedToUtc(addDays(to, 1), "00:00", timezone).toISOString(),
        };
      }),
    ),
  );

  const dentists = await must(
    "dentistas",
    db
      .from("dentists")
      .insert(
        seedDentists.map((d) => ({
          slug: d.slug,
          name: d.name,
          title: d.title,
          specialty: d.specialty,
          license: d.license,
          bio: d.bio,
          photo_path: d.photoPath,
          languages: d.languages,
          sort_order: d.order,
        })),
      )
      .select("id, slug"),
  );
  const dentistId = Object.fromEntries(dentists.map((d) => [d.slug, d.id]));

  await must(
    "servicios por dentista",
    db.from("dentist_services").insert(
      seedDentists.flatMap((d) => d.services.map((s) => ({ dentist_id: dentistId[d.slug], service_id: serviceId[s] }))),
    ),
  );
  await must(
    "horarios de dentistas",
    db.from("dentist_schedules").insert(
      seedDentists.flatMap((d) =>
        d.schedules.flatMap((sch) =>
          sch.weekdays.flatMap((weekday) =>
            sch.ranges.map(([start, end]) => ({
              dentist_id: dentistId[d.slug],
              location_id: locId[sch.location],
              weekday,
              start_time: start,
              end_time: end,
            })),
          ),
        ),
      ),
    ),
  );

  await must("preguntas", db.from("faqs").insert(seedFaqs.map((f, i) => ({ ...f, sort_order: i + 1 }))));
  await must(
    "testimonios",
    db.from("testimonials").insert(seedTestimonials.map((t, i) => ({ ...t, is_sample: true, sort_order: i + 1 }))),
  );

  await must("páginas", db.from("pages").insert(seedPages));
  await insertPosts(dentistId);

  console.log(
    `✓ Semilla cargada: ${services.length} servicios, ${locations.length} sedes, ${dentists.length} dentistas, ${seedFaqs.length} preguntas, ${seedTestimonials.length} testimonios de ejemplo.`,
  );
}

main().catch((err) => {
  console.error("No se pudo cargar la semilla:", err.message);
  process.exit(1);
});
