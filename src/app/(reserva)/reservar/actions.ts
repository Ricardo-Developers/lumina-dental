"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { AVAILABILITY_TAG, getAvailability, type PublicDay } from "@/lib/booking/next-slot";
import { luminaCode, newManageToken } from "@/lib/booking/token";
import { hitRateLimit } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { addDays } from "@/lib/time/opening";

const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);
const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export type BookingErrorCode =
  | "slot_unavailable"
  | "too_soon"
  | "too_far"
  | "too_many_for_phone"
  | "service_unavailable"
  | "dentist_unavailable"
  | "location_unavailable"
  | "invalid_patient"
  | "rate"
  | "generic";

const KNOWN: BookingErrorCode[] = [
  "slot_unavailable",
  "too_soon",
  "too_far",
  "too_many_for_phone",
  "service_unavailable",
  "dentist_unavailable",
  "location_unavailable",
  "invalid_patient",
];

const slotsSchema = z.object({
  service: slug,
  location: slug,
  dentist: slug.nullable(),
  from: localDate,
  days: z.number().int().min(1).max(21),
});

export type SlotsResult = { ok: true; days: PublicDay[] } | { ok: false; error: BookingErrorCode };

/** Horas libres para el asistente. Solo devuelve horas: nunca citas ni pacientes. */
export async function loadSlots(input: z.input<typeof slotsSchema>): Promise<SlotsResult> {
  const parsed = slotsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "generic" };
  const limit = await hitRateLimit("availability", 150, 600);
  if (limit === "limited") return { ok: false, error: "rate" };
  const q = parsed.data;
  try {
    const days = await getAvailability(q.service, q.location, q.dentist, q.from, addDays(q.from, q.days - 1));
    return days ? { ok: true, days } : { ok: false, error: "service_unavailable" };
  } catch {
    return { ok: false, error: "generic" };
  }
}

const bookSchema = z.object({
  service: slug,
  location: slug,
  dentist: slug.nullable(),
  start: z.iso.datetime(),
  name: z.string().trim().min(3).max(80),
  phone: z
    .string()
    .trim()
    .max(25)
    .refine((v) => v.replace(/\D/g, "").length >= 9),
  email: z
    .string()
    .trim()
    .max(120)
    .refine((v) => v === "" || z.email().safeParse(v).success),
  notes: z.string().trim().max(500),
  consent: z.literal(true),
});

export type BookInput = z.input<typeof bookSchema>;
export type BookResult = { ok: false; error: BookingErrorCode };

/**
 * Reserva una cita. El navegador solo envía lo elegido; aquí se buscan los
 * especialistas posibles y la base vuelve a comprobar todo (reglas, horario,
 * colchones) y bloquea la franja. Si sale bien, lleva a la página de la cita.
 */
export async function bookAppointment(input: BookInput): Promise<BookResult> {
  const parsed = bookSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_patient" };
  const limit = await hitRateLimit("booking", 10, 600);
  if (limit === "limited") return { ok: false, error: "rate" };
  if (limit === "error") return { ok: false, error: "generic" };

  const v = parsed.data;
  const db = createAdminClient();
  const [{ data: service }, { data: location }] = await Promise.all([
    db.from("services").select("id").eq("slug", v.service).eq("active", true).eq("bookable", true).maybeSingle(),
    db.from("locations").select("id").eq("slug", v.location).eq("active", true).maybeSingle(),
  ]);
  if (!service) return { ok: false, error: "service_unavailable" };
  if (!location) return { ok: false, error: "location_unavailable" };

  // Especialistas posibles: hacen el tratamiento y atienden en la sede
  let dq = db
    .from("dentists")
    .select("id, slug, dentist_services!inner(service_id), dentist_schedules(location_id)")
    .eq("active", true)
    .eq("accepts_online_booking", true)
    .eq("dentist_services.service_id", service.id)
    .order("sort_order");
  if (v.dentist) dq = dq.eq("slug", v.dentist);
  const { data: dentists, error: dErr } = await dq;
  if (dErr) return { ok: false, error: "generic" };
  const candidates = (dentists ?? [])
    .filter((d) => ((d.dentist_schedules ?? []) as { location_id: string }[]).some((s) => s.location_id === location.id))
    .map((d) => d.id as string);
  if (candidates.length === 0) return { ok: false, error: "dentist_unavailable" };

  const token = newManageToken();
  const { data, error } = await db.rpc("book_appointment", {
    p_service: service.id,
    p_location: location.id,
    p_dentist_ids: candidates,
    p_start: v.start,
    p_patient_name: v.name,
    p_phone: v.phone,
    p_email: v.email || null,
    p_notes: v.notes,
    p_token_hash: token.hash,
  });
  if (error) {
    const code = luminaCode(error.message) as BookingErrorCode | null;
    return { ok: false, error: code && KNOWN.includes(code) ? code : "generic" };
  }

  // La hora ya no está libre: que el próximo visitante no la vea
  updateTag(AVAILABILITY_TAG);
  const row = (data as { code: string }[])[0]!;
  redirect(`/reservar/cita/${row.code}?t=${token.raw}&nueva=1`);
}
