"use server";

import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { CAN, requireStaff, type Staff } from "@/lib/auth/staff";
import { SITE_TAG } from "@/lib/content/site";
import { isAllowedImagePath, storagePrefix } from "@/lib/media/paths";
import { logActivity } from "@/lib/panel/activity";
import { slugify } from "@/lib/panel/media";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

type Result = { ok: true; id?: string } | { ok: false; error: string };

async function guard(): Promise<Staff | null> {
  const staff = await requireStaff();
  return CAN.manageSite(staff.role) ? staff : null;
}

/**
 * Guarda una lista completa (preguntas o testimonios): actualiza las que
 * existen, crea las nuevas, borra las que se quitaron y respeta el orden.
 */
async function saveList(table: "faqs" | "testimonials", rows: Record<string, unknown>[], staff: Staff): Promise<Result> {
  const db = await createSessionClient();
  const { data: existing, error } = await db.from(table).select("id");
  if (error) return { ok: false, error: "forbidden" };
  const keep = new Set(rows.map((r) => r.id).filter(Boolean));
  for (const [i, r] of rows.entries()) {
    const { id, ...fields } = r;
    const record = { ...fields, sort_order: i + 1 };
    const res = id ? await db.from(table).update(record).eq("id", id as string) : await db.from(table).insert(record);
    if (res.error) return { ok: false, error: "forbidden" };
  }
  const removed = (existing ?? []).map((e) => e.id as string).filter((id) => !keep.has(id));
  if (removed.length) {
    const { error: delError } = await db.from(table).delete().in("id", removed);
    if (delError) return { ok: false, error: "forbidden" };
  }
  await logActivity(staff, `${table}.updated`, table, null, { count: rows.length, removed: removed.length });
  updateTag(SITE_TAG);
  return { ok: true };
}

const faqSchema = z.array(
  z.object({ id: z.uuid().nullable(), question: z.string().trim().min(3).max(300), answer: z.string().trim().min(3).max(3000), category: z.string().trim().min(1).max(40), active: z.boolean() }),
).max(200);

export async function saveFaqs(input: z.input<typeof faqSchema>): Promise<Result> {
  const staff = await guard();
  if (!staff) return { ok: false, error: "forbidden" };
  const v = faqSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  return saveList("faqs", v.data, staff);
}

const testimonialSchema = z.array(
  z.object({ id: z.uuid().nullable(), author: z.string().trim().min(2).max(80), context: z.string().trim().max(120), quote: z.string().trim().min(10).max(600), is_sample: z.boolean(), active: z.boolean() }),
).max(100);

export async function saveTestimonials(input: z.input<typeof testimonialSchema>): Promise<Result> {
  const staff = await guard();
  if (!staff) return { ok: false, error: "forbidden" };
  const v = testimonialSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  return saveList("testimonials", v.data, staff);
}

/* ---------- Blog ---------- */

const postSchema = z.object({
  id: z.uuid().nullable(),
  title: z.string().trim().min(3).max(160),
  slug: z.string().regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/).max(90),
  excerpt: z.string().trim().max(300),
  body: z.string().max(60_000),
  cover_path: z.string().max(400).refine(isAllowedImagePath).nullable(),
  author_dentist_id: z.uuid().nullable(),
  status: z.enum(["draft", "published"]),
  published_at: z.iso.datetime().nullable(),
  seo: z.object({ title: z.string().max(70).optional(), description: z.string().max(170).optional() }),
});

export async function savePost(input: z.input<typeof postSchema>): Promise<Result> {
  const staff = await guard();
  if (!staff) return { ok: false, error: "forbidden" };
  const v = postSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const { id, ...row } = v.data;
  const record = {
    ...row,
    slug: row.slug || slugify(row.title),
    // Publicar sin fecha = ahora
    published_at: row.status === "published" ? (row.published_at ?? new Date().toISOString()) : row.published_at,
  };
  const db = await createSessionClient();
  const { data, error } = id ? await db.from("posts").update(record).eq("id", id).select("id").single() : await db.from("posts").insert(record).select("id").single();
  if (error || !data) return { ok: false, error: error?.code === "23505" ? "slug_taken" : "forbidden" };
  await logActivity(staff, id ? "post.updated" : "post.created", "post", data.id, { title: row.title, status: row.status });
  updateTag(SITE_TAG);
  return { ok: true, id: data.id };
}

export async function deletePost(input: { id: string }): Promise<Result> {
  const staff = await guard();
  if (!staff || !z.uuid().safeParse(input.id).success) return { ok: false, error: "forbidden" };
  const db = await createSessionClient();
  const { error, count } = await db.from("posts").delete({ count: "exact" }).eq("id", input.id);
  if (error || !count) return { ok: false, error: "forbidden" };
  await logActivity(staff, "post.deleted", "post", input.id);
  updateTag(SITE_TAG);
  return { ok: true };
}

/* ---------- Imágenes ---------- */

const MAX_BYTES = 4 * 1024 * 1024;

/**
 * Sube una imagen: la gira según la cámara, la achica a 2400 px como máximo,
 * la convierte a WebP y guarda una miniatura borrosa para mostrar mientras carga.
 */
export async function uploadImage(formData: FormData): Promise<Result> {
  const staff = await guard();
  if (!staff) return { ok: false, error: "forbidden" };
  const file = formData.get("file");
  const alt = String(formData.get("alt") ?? "").trim().slice(0, 200);
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "type" };
  if (file.size > MAX_BYTES) return { ok: false, error: "size" };
  if (!alt) return { ok: false, error: "alt" };

  let output: Buffer;
  let width: number;
  let height: number;
  let blur: string;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const { data, info } = await sharp(input, { failOn: "error" }).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    output = data;
    width = info.width;
    height = info.height;
    const tiny = await sharp(data).resize(16).webp({ quality: 40 }).toBuffer();
    blur = `data:image/webp;base64,${tiny.toString("base64")}`;
  } catch {
    return { ok: false, error: "type" };
  }

  const now = new Date();
  const name = `uploads/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${slugify(file.name.replace(/\.\w+$/, "")) || "imagen"}-${randomBytes(3).toString("hex")}.webp`;
  const admin = createAdminClient();
  const up = await admin.storage.from("media").upload(name, output, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (up.error) return { ok: false, error: "generic" };
  const path = `${storagePrefix()}${name}`;
  const { data, error } = await admin.from("media").insert({ path, alt, width, height, blur_data_url: blur }).select("id").single();
  if (error) return { ok: false, error: "generic" };
  await logActivity(staff, "media.uploaded", "media", data.id, { path, alt });
  return { ok: true, id: data.id };
}

export async function updateImageAlt(input: { id: string; alt: string }): Promise<Result> {
  const staff = await guard();
  if (!staff || !z.uuid().safeParse(input.id).success) return { ok: false, error: "forbidden" };
  const db = await createSessionClient();
  const { error } = await db.from("media").update({ alt: input.alt.trim().slice(0, 200) }).eq("id", input.id);
  if (error) return { ok: false, error: "forbidden" };
  updateTag(SITE_TAG);
  return { ok: true };
}

export async function deleteImage(input: { id: string }): Promise<Result> {
  const staff = await guard();
  if (!staff || !z.uuid().safeParse(input.id).success) return { ok: false, error: "forbidden" };
  const admin = createAdminClient();
  const { data } = await admin.from("media").select("path").eq("id", input.id).maybeSingle();
  if (!data) return { ok: false, error: "forbidden" };
  const prefix = storagePrefix();
  if (data.path.startsWith(prefix)) await admin.storage.from("media").remove([data.path.slice(prefix.length)]);
  await admin.from("media").delete().eq("id", input.id);
  await logActivity(staff, "media.deleted", "media", input.id, { path: data.path });
  updateTag(SITE_TAG);
  return { ok: true };
}
