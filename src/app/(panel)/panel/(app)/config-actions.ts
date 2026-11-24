"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { AI_MODELS } from "@/config/ai-models";
import { pingModel, type AiAttempt } from "@/lib/assistant/openrouter";
import { ASSISTANT_TAG, hasAiKey } from "@/lib/assistant/settings";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { AVAILABILITY_TAG } from "@/lib/booking/next-slot";
import { SITE_TAG, getSiteShell } from "@/lib/content/site";
import { logActivity } from "@/lib/panel/activity";
import { hitRateLimit } from "@/lib/security/rate-limit";
import { siteUrl } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

/* ---------- Mensajes ---------- */

export async function setMessageStatus(input: { id: string; status: "new" | "read" | "archived" }): Promise<Result> {
  const staff = await requireStaff();
  if (!CAN.readMessages(staff.role)) return { ok: false, error: "forbidden" };
  const v = z.object({ id: z.uuid(), status: z.enum(["new", "read", "archived"]) }).safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const db = await createSessionClient();
  const { error, count } = await db.from("messages").update({ status: v.data.status }, { count: "exact" }).eq("id", v.data.id);
  if (error || !count) return { ok: false, error: "forbidden" };
  return { ok: true };
}

/* ---------- Reglas de reserva ---------- */

const bookingSchema = z.object({
  timezone: z.string().min(3).max(60).refine((tz) => {
    try {
      new Intl.DateTimeFormat("es", { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }),
  slot_step_minutes: z.number().int().min(5).max(120),
  min_notice_minutes: z.number().int().min(0).max(10_080),
  max_advance_days: z.number().int().min(1).max(365),
  max_future_per_phone: z.number().int().min(1).max(20),
  cancel_window_hours: z.number().int().min(0).max(336),
  auto_confirm: z.boolean(),
});

export async function saveBookingSettings(input: z.input<typeof bookingSchema>): Promise<Result> {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return { ok: false, error: "forbidden" };
  const v = bookingSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const db = await createSessionClient();
  const { error, count } = await db.from("booking_settings").update(v.data, { count: "exact" }).eq("id", 1);
  if (error || !count) return { ok: false, error: "forbidden" };
  await logActivity(staff, "booking.updated", "booking_settings", "1", v.data);
  updateTag(SITE_TAG);
  updateTag(AVAILABILITY_TAG);
  return { ok: true };
}

/* ---------- Asistente ---------- */

const assistantSchema = z.object({
  enabled: z.boolean(),
  aiEnabled: z.boolean(),
  models: z
    .array(z.string().max(120))
    .max(8)
    .refine((ids) => ids.every((id) => AI_MODELS.some((m) => m.id === id)) && new Set(ids).size === ids.length),
  dailyAiLimit: z.number().int().min(0).max(5000),
});

export async function saveAssistantSettings(input: z.input<typeof assistantSchema>): Promise<Result> {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return { ok: false, error: "forbidden" };
  const v = assistantSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const db = await createSessionClient();
  const { error, count } = await db
    .from("assistant_settings")
    .update({ enabled: v.data.enabled, ai_enabled: v.data.aiEnabled, models: v.data.models, daily_ai_limit: v.data.dailyAiLimit }, { count: "exact" })
    .eq("id", 1);
  if (error || !count) return { ok: false, error: "forbidden" };
  await logActivity(staff, "assistant.updated", "assistant_settings", "1", v.data);
  updateTag(ASSISTANT_TAG);
  return { ok: true };
}

/** Prueba cada modelo con una pregunta mínima (en paralelo) y dice cuáles responden. */
export async function testAiModels(input: { models: string[] }): Promise<{ ok: true; results: AiAttempt[] } | { ok: false; error: string }> {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return { ok: false, error: "forbidden" };
  const v = assistantSchema.shape.models.safeParse(input.models);
  if (!v.success) return { ok: false, error: "invalid" };
  if (!hasAiKey()) return { ok: false, error: "noKey" };
  if ((await hitRateLimit("assistant-test", 10, 600)) !== "ok") return { ok: false, error: "rate" };
  const { settings } = await getSiteShell();
  return { ok: true, results: await Promise.all(v.data.map((id) => pingModel(id, settings.name))) };
}

/* ---------- Usuarios (solo dueño) ---------- */

const ROLES = ["owner", "admin", "reception", "dentist"] as const;

const inviteSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  role: z.enum(ROLES),
  dentistId: z.uuid().nullable(),
});

/** Invita por correo: la persona crea su contraseña con el enlace (no hay registro público). */
export async function inviteUser(input: z.input<typeof inviteSchema>): Promise<Result> {
  const staff = await requireStaff();
  if (!CAN.manageUsers(staff.role)) return { ok: false, error: "forbidden" };
  const v = inviteSchema.safeParse({ ...input, email: input.email.trim().toLowerCase() });
  if (!v.success) return { ok: false, error: "invalid" };
  const admin = createAdminClient();
  const { data: existing } = await admin.from("staff").select("user_id").eq("email", v.data.email).maybeSingle();
  if (existing) return { ok: false, error: "exists" };
  const { data, error } = await admin.auth.admin.inviteUserByEmail(v.data.email, {
    data: { full_name: v.data.name },
    redirectTo: `${siteUrl()}/panel/auth/confirmar?siguiente=/panel/auth/nueva-clave`,
  });
  if (error || !data.user) return { ok: false, error: error?.message?.includes("already") ? "exists" : "generic" };
  const { error: sErr } = await admin.from("staff").insert({
    user_id: data.user.id,
    full_name: v.data.name,
    email: v.data.email,
    role: v.data.role,
    dentist_id: v.data.role === "dentist" ? v.data.dentistId : null,
    active: true,
  });
  if (sErr) return { ok: false, error: "generic" };
  await logActivity(staff, "user.invited", "staff", data.user.id, { email: v.data.email, role: v.data.role });
  return { ok: true };
}

const updateSchema = z.object({ userId: z.uuid(), role: z.enum(ROLES), dentistId: z.uuid().nullable(), active: z.boolean() });

/** Cambiar rol, especialista vinculado o acceso. Siempre queda al menos un dueño activo. */
export async function updateStaff(input: z.input<typeof updateSchema>): Promise<Result> {
  const staff = await requireStaff();
  if (!CAN.manageUsers(staff.role)) return { ok: false, error: "forbidden" };
  const v = updateSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  if (v.data.userId === staff.userId && (v.data.role !== "owner" || !v.data.active)) return { ok: false, error: "self" };
  const db = await createSessionClient();
  if (v.data.role !== "owner" || !v.data.active) {
    const { count } = await db.from("staff").select("user_id", { count: "exact", head: true }).eq("role", "owner").eq("active", true).neq("user_id", v.data.userId);
    if (!count) return { ok: false, error: "lastOwner" };
  }
  const { error, count } = await db
    .from("staff")
    .update({ role: v.data.role, dentist_id: v.data.role === "dentist" ? v.data.dentistId : null, active: v.data.active }, { count: "exact" })
    .eq("user_id", v.data.userId);
  if (error || !count) return { ok: false, error: "generic" };
  await logActivity(staff, "user.updated", "staff", v.data.userId, { role: v.data.role, active: v.data.active });
  return { ok: true };
}
