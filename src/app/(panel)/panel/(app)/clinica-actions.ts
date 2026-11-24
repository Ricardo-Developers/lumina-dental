"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { CAN, requireStaff, type Staff } from "@/lib/auth/staff";
import { AVAILABILITY_TAG } from "@/lib/booking/next-slot";
import { zonedToUtc } from "@/lib/booking/zoned-time";
import { SITE_TAG } from "@/lib/content/site";
import { isAllowedImagePath } from "@/lib/media/paths";
import { logActivity } from "@/lib/panel/activity";
import { slugify } from "@/lib/panel/media";
import { createSessionClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/time/opening";

type Result = { ok: true; id?: string; slug?: string } | { ok: false; error: string };

const time = z.string().regex(/^\d{2}:\d{2}$/);
const range = z.object({ weekday: z.number().int().min(0).max(6), start: time, end: time }).refine((r) => r.end > r.start);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(80);
const imagePath = z.string().max(400).refine(isAllowedImagePath).nullable();

async function guard(): Promise<Staff | null> {
  const staff = await requireStaff();
  return CAN.manageClinic(staff.role) ? staff : null;
}

/** Tras guardar: el sitio y las horas libres se actualizan al instante. */
function refreshSite() {
  updateTag(SITE_TAG);
  updateTag(AVAILABILITY_TAG);
}

/**
 * Reemplaza filas hijas (horarios, tratamientos por especialista) sin dejar
 * huecos: primero inserta las nuevas y solo después borra las anteriores.
 */
async function replaceRows(table: string, match: Record<string, string>, rows: Record<string, unknown>[], keyCols: string[]) {
  const db = await createSessionClient();
  let q = db.from(table).select(keyCols.join(", "));
  for (const [k, v] of Object.entries(match)) q = q.eq(k, v);
  const { data: before, error: readError } = await q;
  if (readError) return readError;
  // "09:00:00" (base) y "09:00" (formulario) son la misma hora; los identificadores se comparan completos
  const norm = (v: unknown) => (/^\d{2}:\d{2}(:\d{2})?$/.test(String(v)) ? String(v).slice(0, 5) : String(v));
  const key = (r: Record<string, unknown>) => keyCols.map((c) => norm(r[c])).join("|");
  const want = new Set(rows.map(key));
  const have = new Set(((before ?? []) as unknown as Record<string, unknown>[]).map(key));
  const toInsert = rows.filter((r) => !have.has(key(r)));
  if (toInsert.length) {
    const { error } = await db.from(table).insert(toInsert);
    if (error) return error;
  }
  for (const old of (before ?? []) as unknown as Record<string, unknown>[]) {
    if (want.has(key(old))) continue;
    let del = db.from(table).delete();
    for (const c of keyCols) del = del.eq(c, old[c] as string);
    const { error } = await del;
    if (error) return error;
  }
  return null;
}

/* ---------- Especialistas ---------- */

const dentistSchema = z.object({
  id: z.uuid().nullable(),
  name: z.string().trim().min(2).max(120),
  slug: slug.or(z.literal("")),
  title: z.string().trim().max(20),
  specialty: z.string().trim().max(120),
  license: z.string().trim().max(60),
  bio: z.string().trim().max(2000),
  photo_path: imagePath,
  languages: z.array(z.string().trim().min(1).max(40)).max(10),
  active: z.boolean(),
  accepts_online_booking: z.boolean(),
  sort_order: z.number().int().min(0).max(999),
  services: z.array(z.uuid()).max(100),
  schedules: z.array(range.and(z.object({ location_id: z.uuid() }))).max(200),
});

export async function saveDentist(input: z.input<typeof dentistSchema>): Promise<Result> {
  const staff = await guard();
  if (!staff) return { ok: false, error: "forbidden" };
  const v = dentistSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const { id, services, schedules, ...row } = v.data;
  const db = await createSessionClient();
  const record = { ...row, slug: row.slug || slugify(row.name), languages: row.languages.filter(Boolean) };
  const { data, error } = id ? await db.from("dentists").update(record).eq("id", id).select("id, slug").single() : await db.from("dentists").insert(record).select("id, slug").single();
  if (error || !data) return { ok: false, error: error?.code === "23505" ? "slug_taken" : "forbidden" };
  const e1 = await replaceRows("dentist_services", { dentist_id: data.id }, services.map((s) => ({ dentist_id: data.id, service_id: s })), ["dentist_id", "service_id"]);
  const e2 = await replaceRows(
    "dentist_schedules",
    { dentist_id: data.id },
    schedules.map((s) => ({ dentist_id: data.id, location_id: s.location_id, weekday: s.weekday, start_time: s.start, end_time: s.end })),
    ["location_id", "weekday", "start_time", "end_time"],
  );
  if (e1 || e2) return { ok: false, error: "partial" };
  await logActivity(staff, id ? "dentist.updated" : "dentist.created", "dentist", data.id, { name: row.name });
  refreshSite();
  return { ok: true, id: data.id, slug: data.slug };
}

/* ---------- Tratamientos ---------- */

const serviceSchema = z.object({
  id: z.uuid().nullable(),
  name: z.string().trim().min(2).max(120),
  slug: slug.or(z.literal("")),
  category_id: z.uuid(),
  summary: z.string().trim().max(160),
  description: z.string().max(8000),
  details: z.object({
    forWho: z.array(z.string().max(200)).max(20),
    includes: z.array(z.string().max(200)).max(20),
    steps: z.array(z.object({ title: z.string().max(120), text: z.string().max(400) })).max(12),
    faqs: z.array(z.object({ question: z.string().max(200), answer: z.string().max(1200) })).max(20),
  }),
  duration_minutes: z.number().int().min(5).max(480),
  buffer_before_minutes: z.number().int().min(0).max(120),
  buffer_after_minutes: z.number().int().min(0).max(120),
  price_from: z.number().min(0).max(1_000_000).nullable(),
  price_note: z.string().trim().max(200),
  image_path: imagePath,
  bookable: z.boolean(),
  active: z.boolean(),
  sort_order: z.number().int().min(0).max(999),
});

export async function saveService(input: z.input<typeof serviceSchema>): Promise<Result> {
  const staff = await guard();
  if (!staff) return { ok: false, error: "forbidden" };
  const v = serviceSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const { id, ...row } = v.data;
  const clean = {
    ...row,
    slug: row.slug || slugify(row.name),
    details: {
      forWho: row.details.forWho.filter((x) => x.trim()),
      includes: row.details.includes.filter((x) => x.trim()),
      steps: row.details.steps.filter((x) => x.title.trim()),
      faqs: row.details.faqs.filter((x) => x.question.trim()),
    },
  };
  const db = await createSessionClient();
  const { data, error } = id ? await db.from("services").update(clean).eq("id", id).select("id, slug").single() : await db.from("services").insert(clean).select("id, slug").single();
  if (error || !data) return { ok: false, error: error?.code === "23505" ? "slug_taken" : "forbidden" };
  await logActivity(staff, id ? "service.updated" : "service.created", "service", data.id, { name: row.name });
  refreshSite();
  return { ok: true, id: data.id, slug: data.slug };
}

/* ---------- Sedes ---------- */

const locationSchema = z.object({
  id: z.uuid().nullable(),
  name: z.string().trim().min(2).max(120),
  slug: slug.or(z.literal("")),
  district: z.string().trim().max(120),
  address: z.string().trim().min(3).max(200),
  reference: z.string().trim().max(200),
  phone: z.string().trim().max(25),
  phone_display: z.string().trim().max(40),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  image_path: imagePath,
  active: z.boolean(),
  sort_order: z.number().int().min(0).max(999),
  hours: z.array(range).max(50),
});

export async function saveLocation(input: z.input<typeof locationSchema>): Promise<Result> {
  const staff = await guard();
  if (!staff) return { ok: false, error: "forbidden" };
  const v = locationSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const { id, hours, ...row } = v.data;
  const db = await createSessionClient();
  const record = { ...row, slug: row.slug || slugify(row.name) };
  const { data, error } = id ? await db.from("locations").update(record).eq("id", id).select("id, slug").single() : await db.from("locations").insert(record).select("id, slug").single();
  if (error || !data) return { ok: false, error: error?.code === "23505" ? "slug_taken" : "forbidden" };
  const e = await replaceRows(
    "location_hours",
    { location_id: data.id },
    hours.map((h) => ({ location_id: data.id, weekday: h.weekday, start_time: h.start, end_time: h.end })),
    ["weekday", "start_time", "end_time"],
  );
  if (e) return { ok: false, error: "partial" };
  await logActivity(staff, id ? "location.updated" : "location.created", "location", data.id, { name: row.name });
  refreshSite();
  return { ok: true, id: data.id, slug: data.slug };
}

/* ---------- Vacaciones, cierres y feriados ---------- */

const blockSchema = z.object({
  kind: z.enum(["vacation", "block", "closure", "holiday"]),
  dentist_id: z.uuid().nullable(),
  location_id: z.uuid().nullable(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().trim().max(200),
  timezone: z.string().max(60),
});

/** Días completos sin atención (de "desde" a "hasta", ambos incluidos, en hora de la clínica). */
export async function addBlock(input: z.input<typeof blockSchema>): Promise<Result> {
  const staff = await requireStaff();
  const v = blockSchema.safeParse(input);
  if (!v.success || v.data.to < v.data.from) return { ok: false, error: "invalid" };
  // Recepción puede cargar ausencias; feriados y cierres, solo administración
  if ((v.data.kind === "holiday" || v.data.kind === "closure") && !CAN.manageClinic(staff.role)) return { ok: false, error: "forbidden" };
  const db = await createSessionClient();
  const { data, error } = await db
    .from("time_blocks")
    .insert({
      kind: v.data.kind,
      dentist_id: v.data.dentist_id,
      location_id: v.data.location_id,
      starts_at: zonedToUtc(v.data.from, "00:00", v.data.timezone).toISOString(),
      ends_at: zonedToUtc(addDays(v.data.to, 1), "00:00", v.data.timezone).toISOString(),
      reason: v.data.reason,
      created_by: staff.userId,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "forbidden" };
  await logActivity(staff, "block.created", "time_block", String(data.id), { kind: v.data.kind, from: v.data.from, to: v.data.to });
  refreshSite();
  return { ok: true };
}

export async function removeBlock(input: { id: string }): Promise<Result> {
  const staff = await requireStaff();
  if (!z.uuid().safeParse(input.id).success) return { ok: false, error: "invalid" };
  const db = await createSessionClient();
  const { error, count } = await db.from("time_blocks").delete({ count: "exact" }).eq("id", input.id);
  if (error || !count) return { ok: false, error: "forbidden" };
  await logActivity(staff, "block.removed", "time_block", input.id);
  refreshSite();
  return { ok: true };
}
