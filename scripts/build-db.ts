/**
 * Genera la base de datos completa desde una sola fuente:
 *
 *   npm run db:build
 *
 *  supabase/seed.sql  -> datos iniciales (desde src/seed/*.ts)
 *  supabase/setup.sql -> migraciones + semilla, para pegar de una vez en
 *                        Supabase > SQL Editor > Run (proyecto nuevo).
 *
 * La semilla solo se aplica si la base está vacía (no hay site_settings):
 * nunca sobrescribe lo que se edite después desde el panel.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { seedFaqs, seedTestimonials } from "../src/seed/content";
import { seedPages } from "../src/seed/pages";
import { seedPosts } from "../src/seed/posts";
import { seedServiceDetails } from "../src/seed/service-details";
import { seedCategories, seedLocations, seedServices, seedSettings } from "../src/seed/site";
import { seedDentists, seedServiceBuffers } from "../src/seed/team";

const ROOT = path.resolve(import.meta.dirname, "..");
const MIGRATIONS = path.join(ROOT, "supabase", "migrations");

const lit = (v: string | number | boolean | null | undefined): string => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return `'${v.replace(/'/g, "''")}'`;
};
const json = (v: unknown) => `${lit(JSON.stringify(v))}::jsonb`;
const arr = (v: string[]) => `array[${v.map(lit).join(", ")}]::text[]`;
const id = (table: string, slug: string) => `(select id from public.${table} where slug = ${lit(slug)})`;

function buildSeed(): string {
  const out: string[] = [];
  const { timezone, ...settingsData } = seedSettings;
  void timezone; // la zona horaria vive en booking_settings

  out.push(`insert into public.site_settings (id, data, theme) values (1, ${json(settingsData)}, ${json({})});`);
  out.push(
    `insert into public.booking_settings (id, timezone, slot_step_minutes, min_notice_minutes, max_advance_days, max_future_per_phone, cancel_window_hours, auto_confirm)
     values (1, ${lit(seedSettings.timezone)}, 15, 120, 60, 2, 24, true);`,
  );

  for (const c of seedCategories) {
    out.push(`insert into public.service_categories (slug, name, sort_order) values (${lit(c.slug)}, ${lit(c.name)}, ${c.order});`);
  }

  for (const s of seedServices) {
    const b = seedServiceBuffers[s.slug] ?? { before: 0, after: 10 };
    const d = seedServiceDetails[s.slug];
    out.push(
      `insert into public.services (slug, category_id, name, summary, description, details, price_note, image_path, duration_minutes, buffer_before_minutes, buffer_after_minutes, price_from, sort_order)
       values (${lit(s.slug)}, ${id("service_categories", s.categorySlug)}, ${lit(s.name)}, ${lit(s.summary)}, ${lit(d?.description ?? "")}, ${json(d?.details ?? {})}, ${lit(d?.priceNote ?? "")}, ${lit(d?.imagePath ?? null)}, ${s.durationMinutes}, ${b.before}, ${b.after}, ${lit(s.priceFrom)}, ${s.order});`,
    );
  }

  for (const l of seedLocations) {
    out.push(
      `insert into public.locations (slug, name, district, address, reference, phone, phone_display, lat, lng, sort_order)
       values (${lit(l.slug)}, ${lit(l.name)}, ${lit(l.district)}, ${lit(l.address)}, ${lit(l.reference)}, ${lit(l.phone)}, ${lit(l.phoneDisplay)}, ${l.lat}, ${l.lng}, ${l.order});`,
    );
    for (const [weekday, ranges] of Object.entries(l.hours)) {
      for (const r of ranges) {
        out.push(
          `insert into public.location_hours (location_id, weekday, start_time, end_time) values (${id("locations", l.slug)}, ${weekday}, ${lit(r.start)}, ${lit(r.end)});`,
        );
      }
    }
  }

  // Feriados de toda la clínica (sede y dentista nulos), en hora de Lima
  const holidays = new Map<string, string>();
  for (const l of seedLocations) for (const c of l.closures) holidays.set(`${c.from}|${c.to}`, c.reason);
  for (const [key, reason] of holidays) {
    const [from, to] = key.split("|") as [string, string];
    out.push(
      `insert into public.time_blocks (kind, starts_at, ends_at, reason)
       values ('holiday', public.local_to_utc(${lit(from)}::date, '00:00', ${lit(seedSettings.timezone)}), public.local_to_utc(${lit(to)}::date + 1, '00:00', ${lit(seedSettings.timezone)}), ${lit(reason)});`,
    );
  }

  for (const d of seedDentists) {
    out.push(
      `insert into public.dentists (slug, name, title, specialty, license, bio, photo_path, languages, sort_order)
       values (${lit(d.slug)}, ${lit(d.name)}, ${lit(d.title)}, ${lit(d.specialty)}, ${lit(d.license)}, ${lit(d.bio)}, ${lit(d.photoPath)}, ${arr(d.languages)}, ${d.order});`,
    );
    for (const s of d.services) {
      out.push(`insert into public.dentist_services (dentist_id, service_id) values (${id("dentists", d.slug)}, ${id("services", s)});`);
    }
    for (const sch of d.schedules) {
      for (const weekday of sch.weekdays) {
        for (const [start, end] of sch.ranges) {
          out.push(
            `insert into public.dentist_schedules (dentist_id, location_id, weekday, start_time, end_time) values (${id("dentists", d.slug)}, ${id("locations", sch.location)}, ${weekday}, ${lit(start)}, ${lit(end)});`,
          );
        }
      }
    }
  }

  seedFaqs.forEach((f, i) => {
    out.push(`insert into public.faqs (question, answer, category, sort_order) values (${lit(f.question)}, ${lit(f.answer)}, ${lit(f.category)}, ${i + 1});`);
  });
  seedTestimonials.forEach((t, i) => {
    out.push(
      `insert into public.testimonials (author, context, quote, is_sample, sort_order) values (${lit(t.author)}, ${lit(t.context)}, ${lit(t.quote)}, true, ${i + 1});`,
    );
  });

  for (const p of seedPosts) {
    out.push(
      `insert into public.posts (slug, title, excerpt, body, cover_path, author_dentist_id, status, published_at)
       values (${lit(p.slug)}, ${lit(p.title)}, ${lit(p.excerpt)}, ${lit(p.body)}, ${lit(p.coverPath)}, ${id("dentists", p.author)}, 'published', ${lit(p.publishedAt)});`,
    );
  }

  const pages = seedPages.map(
    (p) => `insert into public.pages (slug, title, sections, seo) values (${lit(p.slug)}, ${lit(p.title)}, ${json(p.sections)}, ${json(p.seo)}) on conflict (slug) do nothing;`,
  );

  return [
    "-- =============================================================================",
    "-- Lumina Dental · Datos iniciales de EJEMPLO (generado por scripts/build-db.ts)",
    "-- No editar a mano: cambia src/seed/*.ts y ejecuta `npm run db:build`.",
    "-- Solo se aplica si la base está vacía.",
    "-- =============================================================================",
    "do $seed$",
    "begin",
    "  if exists (select 1 from public.site_settings) then",
    "    raise notice 'La base ya tiene datos: no se carga la semilla.';",
    "    return;",
    "  end if;",
    "",
    ...out.map((s) => `  ${s.replace(/\n\s*/g, "\n    ")}`),
    "end",
    "$seed$;",
    "",
    "-- Páginas: se agregan las que falten, sin tocar las existentes",
    ...pages,
    "",
  ].join("\n");
}

function main() {
  const seed = buildSeed();
  writeFileSync(path.join(ROOT, "supabase", "seed.sql"), seed);

  const migrations = readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const setup = [
    "-- =============================================================================",
    "-- Lumina Dental · setup.sql",
    "-- Pega TODO este archivo en Supabase > SQL Editor > New query y pulsa Run.",
    "-- Crea las tablas, la seguridad (RLS), las funciones de reserva y los datos",
    "-- de ejemplo. Generado por `npm run db:build`: no editar a mano.",
    "-- =============================================================================",
    "",
    ...migrations.map((f) => `-- >>> ${f}\n${readFileSync(path.join(MIGRATIONS, f), "utf8")}`),
    `-- >>> seed.sql\n${seed}`,
  ].join("\n");
  writeFileSync(path.join(ROOT, "supabase", "setup.sql"), setup);

  console.log(`✓ supabase/seed.sql (${(seed.length / 1024).toFixed(1)} KB)`);
  console.log(`✓ supabase/setup.sql (${migrations.length} migraciones + semilla, ${(setup.length / 1024).toFixed(1)} KB)`);
}

main();
