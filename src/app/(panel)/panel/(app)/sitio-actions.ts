"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { FONT_OPTIONS } from "@/config/font-options";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { isHex, themeChecks } from "@/lib/color/contrast";
import { PAGE_SLUGS } from "@/lib/content/page-types";
import { SITE_TAG } from "@/lib/content/site";
import { isAllowedImagePath } from "@/lib/media/paths";
import { logActivity } from "@/lib/panel/activity";
import { createSessionClient } from "@/lib/supabase/server";
import { seedHome } from "@/seed/pages";
import { seedSettings } from "@/seed/site";
import { seedSitePages } from "@/seed/site-pages";

type Result = { ok: true } | { ok: false; error: string; path?: string };

const kind = (v: unknown) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);

/**
 * El contenido editado debe conservar la forma que espera la página: cada
 * clave de la semilla sigue siendo del mismo tipo (texto, número, lista…).
 * Devuelve la ruta del primer campo que no coincide, o null si todo va bien.
 */
function shapeError(seed: unknown, value: unknown, path = ""): string | null {
  if (seed === undefined || seed === null) return null;
  if (kind(seed) !== kind(value)) return path || "(raíz)";
  if (Array.isArray(seed) && Array.isArray(value)) {
    const model = seed[0];
    if (model === undefined) return null;
    for (let i = 0; i < value.length; i++) {
      const e = shapeError(model, value[i], `${path}[${i}]`);
      if (e) return e;
    }
    return null;
  }
  if (typeof seed === "object" && typeof value === "object") {
    for (const [k, v] of Object.entries(seed as Record<string, unknown>)) {
      if (!(k in (value as Record<string, unknown>))) continue; // la semilla completa lo que falte
      const e = shapeError(v, (value as Record<string, unknown>)[k], path ? `${path}.${k}` : k);
      if (e) return e;
    }
  }
  return null;
}

const SEEDS: Record<string, unknown> = {
  inicio: seedHome,
  ...Object.fromEntries((Object.keys(PAGE_SLUGS) as (keyof typeof PAGE_SLUGS)[]).map((k) => [PAGE_SLUGS[k], seedSitePages[k]])),
};

/** Guardar los textos de una página. Se ve en el sitio en segundos. */
export async function savePageSections(input: { slug: string; sections: unknown }): Promise<Result> {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return { ok: false, error: "forbidden" };
  const seed = SEEDS[input.slug];
  if (!seed) return { ok: false, error: "invalid" };
  if (JSON.stringify(input.sections).length > 400_000) return { ok: false, error: "too_big" };
  const bad = shapeError(seed, input.sections);
  if (bad) return { ok: false, error: "shape", path: bad };
  const db = await createSessionClient();
  const { error, count } = await db.from("pages").update({ sections: input.sections, updated_at: new Date().toISOString() }, { count: "exact" }).eq("slug", input.slug);
  if (error || !count) return { ok: false, error: "forbidden" };
  await logActivity(staff, "page.updated", "page", input.slug);
  updateTag(SITE_TAG);
  updateTag(`page:${input.slug}`);
  return { ok: true };
}

/** Guardar datos generales (nombre, contacto, aviso, redes, menú, pie, textos). */
export async function saveSiteSettings(input: { data: unknown }): Promise<Result> {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return { ok: false, error: "forbidden" };
  const { timezone, ...seed } = seedSettings;
  void timezone;
  if (JSON.stringify(input.data).length > 200_000) return { ok: false, error: "too_big" };
  const bad = shapeError(seed, input.data);
  if (bad) return { ok: false, error: "shape", path: bad };
  const data = input.data as { name?: string; contact?: { email?: string } };
  if (!data.name?.trim()) return { ok: false, error: "shape", path: "name" };
  const db = await createSessionClient();
  const { error, count } = await db.from("site_settings").update({ data: input.data, updated_at: new Date().toISOString() }, { count: "exact" }).eq("id", 1);
  if (error || !count) return { ok: false, error: "forbidden" };
  await logActivity(staff, "settings.updated", "site_settings", "1");
  updateTag(SITE_TAG);
  return { ok: true };
}

const themeSchema = z.object({
  brand: z.string().refine(isHex),
  gold: z.string().refine(isHex),
  fonts: z.object({ display: z.enum(Object.keys(FONT_OPTIONS) as [string, ...string[]]), text: z.enum(Object.keys(FONT_OPTIONS) as [string, ...string[]]) }),
  logoPath: z.string().max(400).refine(isAllowedImagePath).nullable(),
});

/** Colores de marca y acento (con contraste AA obligatorio), letras y logo. */
export async function saveTheme(input: z.input<typeof themeSchema>): Promise<Result> {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return { ok: false, error: "forbidden" };
  const v = themeSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  if (themeChecks(v.data.brand, v.data.gold).some((c) => !c.ok)) return { ok: false, error: "contrast" };
  const db = await createSessionClient();
  const { error, count } = await db.from("site_settings").update({ theme: v.data, updated_at: new Date().toISOString() }, { count: "exact" }).eq("id", 1);
  if (error || !count) return { ok: false, error: "forbidden" };
  await logActivity(staff, "theme.updated", "site_settings", "1", { brand: v.data.brand, gold: v.data.gold, fonts: v.data.fonts });
  updateTag(SITE_TAG);
  return { ok: true };
}
