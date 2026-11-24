"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { AVAILABILITY_TAG, getAvailability } from "@/lib/booking/next-slot";
import { luminaCode, newManageToken } from "@/lib/booking/token";
import { logActivity } from "@/lib/panel/activity";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const id = z.uuid();
const STATUSES = ["pending", "confirmed", "completed", "cancelled", "no_show"] as const;

/** Confirmar, marcar atendida, no asistió o cancelar. La base aplica los permisos de cada rol. */
export async function setStatus(input: { id: string; status: (typeof STATUSES)[number]; reason?: string }): Promise<ActionResult> {
  const staff = await requireStaff();
  const v = z.object({ id, status: z.enum(STATUSES), reason: z.string().max(500).optional() }).safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const db = await createSessionClient();
  const patch: Record<string, unknown> = { status: v.data.status };
  if (v.data.status === "cancelled") Object.assign(patch, { cancelled_at: new Date().toISOString(), cancel_reason: v.data.reason ?? "" });
  const { data, error } = await db.from("appointments").update(patch).eq("id", v.data.id).select("code").maybeSingle();
  if (error || !data) return { ok: false, error: error?.code === "23P01" ? "conflict" : "forbidden" };
  await logActivity(staff, `appointment.${v.data.status}`, "appointment", v.data.id, { code: data.code, reason: v.data.reason });
  updateTag(AVAILABILITY_TAG);
  return { ok: true };
}

/**
 * Mover una cita (otra hora, otro día u otro especialista). Respeta la duración
 * y los colchones del tratamiento; la base impide que se cruce con otra cita.
 */
export async function moveAppointment(input: { id: string; start: string; dentistId?: string }): Promise<ActionResult> {
  const staff = await requireStaff();
  const v = z.object({ id, start: z.iso.datetime(), dentistId: z.uuid().optional() }).safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const db = await createSessionClient();
  const { data: appt } = await db
    .from("appointments")
    .select("code, starts_at, dentist_id, services(duration_minutes, buffer_before_minutes, buffer_after_minutes)")
    .eq("id", v.data.id)
    .maybeSingle();
  if (!appt) return { ok: false, error: "forbidden" };
  const s = appt.services as unknown as { duration_minutes: number; buffer_before_minutes: number; buffer_after_minutes: number };
  const start = new Date(v.data.start);
  const end = new Date(start.getTime() + s.duration_minutes * 60000);
  const occStart = new Date(start.getTime() - s.buffer_before_minutes * 60000);
  const occEnd = new Date(end.getTime() + s.buffer_after_minutes * 60000);
  const { error } = await db
    .from("appointments")
    .update({
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      occupied: `[${occStart.toISOString()},${occEnd.toISOString()})`,
      ...(v.data.dentistId ? { dentist_id: v.data.dentistId } : {}),
    })
    .eq("id", v.data.id);
  if (error) return { ok: false, error: error.code === "23P01" ? "conflict" : "forbidden" };
  await logActivity(staff, "appointment.moved", "appointment", v.data.id, { code: appt.code, from: appt.starts_at, to: start.toISOString(), dentist: v.data.dentistId });
  updateTag(AVAILABILITY_TAG);
  return { ok: true };
}

export async function saveNotes(input: { id: string; notes: string }): Promise<ActionResult> {
  const staff = await requireStaff();
  const v = z.object({ id, notes: z.string().max(4000) }).safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const db = await createSessionClient();
  const { error, data } = await db.from("appointments").update({ internal_notes: v.data.notes }).eq("id", v.data.id).select("id").maybeSingle();
  if (error || !data) return { ok: false, error: "forbidden" };
  await logActivity(staff, "appointment.notes", "appointment", v.data.id);
  return { ok: true };
}

/** Enlace nuevo de gestión para el paciente (el anterior deja de funcionar). */
export async function regenerateLink(input: { id: string }): Promise<ActionResult<{ code: string; token: string }>> {
  const staff = await requireStaff();
  if (!CAN.manageAppointments(staff.role)) return { ok: false, error: "forbidden" };
  if (!id.safeParse(input.id).success) return { ok: false, error: "invalid" };
  const token = newManageToken();
  const db = await createSessionClient();
  const { data, error } = await db.from("appointments").update({ manage_token_hash: token.hash }).eq("id", input.id).select("code").maybeSingle();
  if (error || !data) return { ok: false, error: "forbidden" };
  await logActivity(staff, "appointment.link", "appointment", input.id, { code: data.code });
  return { ok: true, code: data.code, token: token.raw };
}

/** Pacientes para el formulario de cita manual (por nombre o teléfono). */
export async function searchPatients(q: string): Promise<{ id: string; name: string; phone: string; email: string | null }[]> {
  const staff = await requireStaff();
  if (!CAN.managePatients(staff.role)) return [];
  const term = q.trim().slice(0, 60);
  if (term.length < 2) return [];
  const db = await createSessionClient();
  const digits = term.replace(/\D/g, "");
  const query = db.from("patients").select("id, full_name, phone, email").order("full_name").limit(8);
  const { data } = digits.length >= 4 ? await query.ilike("phone_normalized", `%${digits}%`) : await query.ilike("full_name", `%${term.replace(/[%,()]/g, " ")}%`);
  return (data ?? []).map((p) => ({ id: p.id, name: p.full_name, phone: p.phone, email: p.email }));
}

/** Horas libres de un día para el formulario de cita manual. */
export async function freeTimes(input: { service: string; location: string; dentist: string | null; date: string }) {
  await requireStaff();
  const v = z.object({ service: z.string().max(80), location: z.string().max(80), dentist: z.string().max(80).nullable(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).safeParse(input);
  if (!v.success) return [];
  const days = await getAvailability(v.data.service, v.data.location, v.data.dentist, v.data.date, v.data.date);
  return days?.[0]?.slots ?? [];
}

const manualSchema = z.object({
  patientId: z.uuid().nullable(),
  name: z.string().trim().min(3).max(80),
  phone: z.string().trim().max(25).refine((p) => p.replace(/\D/g, "").length >= 7),
  email: z.string().trim().max(120),
  service: z.uuid(),
  location: z.uuid(),
  dentist: z.uuid().nullable(),
  start: z.iso.datetime(),
  source: z.enum(["admin", "phone"]),
  notes: z.string().max(2000),
});

/**
 * Cita creada por el equipo (teléfono, WhatsApp, recepción). Usa la misma
 * función que la web, sin las reglas de reserva en línea (aviso mínimo,
 * anticipación, límite por teléfono), pero sí sin cruces de horario.
 */
export async function createManualAppointment(input: z.input<typeof manualSchema>): Promise<ActionResult<{ id: string; code: string; token: string }>> {
  const staff = await requireStaff();
  if (!CAN.manageAppointments(staff.role)) return { ok: false, error: "forbidden" };
  const v = manualSchema.safeParse(input);
  if (!v.success) return { ok: false, error: "invalid" };
  const d = v.data;
  const admin = createAdminClient();

  let dentistIds: string[];
  if (d.dentist) dentistIds = [d.dentist];
  else {
    const { data } = await admin
      .from("dentists")
      .select("id, dentist_services!inner(service_id), dentist_schedules(location_id)")
      .eq("active", true)
      .eq("dentist_services.service_id", d.service)
      .order("sort_order");
    dentistIds = (data ?? []).filter((x) => ((x.dentist_schedules ?? []) as { location_id: string }[]).some((s) => s.location_id === d.location)).map((x) => x.id as string);
  }
  if (dentistIds.length === 0) return { ok: false, error: "dentist_unavailable" };

  const token = newManageToken();
  const { data, error } = await admin.rpc("book_appointment", {
    p_service: d.service,
    p_location: d.location,
    p_dentist_ids: dentistIds,
    p_start: d.start,
    p_patient_name: d.name,
    p_phone: d.phone,
    p_email: d.email || null,
    p_notes: "",
    p_token_hash: token.hash,
    p_source: d.source,
    p_enforce_rules: false,
    p_created_by: staff.userId,
  });
  if (error) return { ok: false, error: luminaCode(error.message) ?? "generic" };
  const row = (data as { appointment_id: string; code: string }[])[0]!;
  if (d.notes) await admin.from("appointments").update({ internal_notes: d.notes }).eq("id", row.appointment_id);
  await logActivity(staff, "appointment.created", "appointment", row.appointment_id, { code: row.code, source: d.source });
  updateTag(AVAILABILITY_TAG);
  return { ok: true, id: row.appointment_id, code: row.code, token: token.raw };
}
