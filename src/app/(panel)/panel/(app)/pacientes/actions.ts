"use server";

import { z } from "zod";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { normalizePhone } from "@/lib/booking/phone";
import { logActivity } from "@/lib/panel/activity";
import { createSessionClient } from "@/lib/supabase/server";

const schema = z.object({
  id: z.uuid(),
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(25).refine((p) => p.replace(/\D/g, "").length >= 7),
  email: z.string().trim().max(160).refine((e) => e === "" || z.email().safeParse(e).success),
  birth_date: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  notes: z.string().max(4000),
});

/** Guardar datos de un paciente (recepción, administración y dueño). */
export async function savePatient(input: z.input<typeof schema>): Promise<{ ok: true } | { ok: false; error: string }> {
  const staff = await requireStaff();
  if (!CAN.managePatients(staff.role)) return { ok: false, error: "forbidden" };
  const v = schema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const db = await createSessionClient();
  const { error } = await db
    .from("patients")
    .update({
      full_name: v.data.full_name,
      phone: v.data.phone,
      phone_normalized: normalizePhone(v.data.phone),
      email: v.data.email || null,
      birth_date: v.data.birth_date || null,
      notes: v.data.notes,
    })
    .eq("id", v.data.id);
  if (error) return { ok: false, error: error.code === "23505" ? "phone_taken" : "forbidden" };
  await logActivity(staff, "patient.updated", "patient", v.data.id);
  return { ok: true };
}
