"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { AVAILABILITY_TAG } from "@/lib/booking/next-slot";
import { hashToken, luminaCode } from "@/lib/booking/token";
import { hitRateLimit } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

const base = { code: z.string().regex(/^LUM-[2-9A-HJ-NP-Z]{6}$/), token: z.string().min(20).max(100) };
const cancelSchema = z.object({ ...base, reason: z.string().trim().max(500) });
const rescheduleSchema = z.object({ ...base, start: z.iso.datetime() });

export type ManageResult = { ok: true } | { ok: false; error: string };

/** Cancelar con código + enlace privado. La base aplica la ventana de cancelación. */
export async function cancelAppointment(input: z.input<typeof cancelSchema>): Promise<ManageResult> {
  const parsed = cancelSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "generic" };
  if ((await hitRateLimit("manage", 20, 600)) === "limited") return { ok: false, error: "rate" };
  const v = parsed.data;
  const { error } = await createAdminClient().rpc("cancel_appointment_by_token", { p_code: v.code, p_token_hash: hashToken(v.token), p_reason: v.reason });
  if (error) return { ok: false, error: luminaCode(error.message) ?? "generic" };
  updateTag(AVAILABILITY_TAG);
  return { ok: true };
}

/** Cambiar de hora con el mismo especialista, sede y tratamiento. Mantiene código y enlace. */
export async function rescheduleAppointment(input: z.input<typeof rescheduleSchema>): Promise<ManageResult> {
  const parsed = rescheduleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "generic" };
  if ((await hitRateLimit("manage", 20, 600)) === "limited") return { ok: false, error: "rate" };
  const v = parsed.data;
  const { error } = await createAdminClient().rpc("reschedule_appointment_by_token", {
    p_code: v.code,
    p_token_hash: hashToken(v.token),
    p_new_start: v.start,
    p_dentist_ids: null,
  });
  if (error) return { ok: false, error: luminaCode(error.message) ?? "generic" };
  updateTag(AVAILABILITY_TAG);
  return { ok: true };
}
