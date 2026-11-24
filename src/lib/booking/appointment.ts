import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken } from "./token";

export type AppointmentStatus = "pending" | "confirmed" | "cancelled" | "completed" | "no_show";

export type AppointmentView = {
  code: string;
  status: AppointmentStatus;
  startsAt: string;
  endsAt: string;
  serviceName: string;
  serviceSlug: string;
  dentistName: string;
  dentistSlug: string;
  locationName: string;
  locationSlug: string;
  locationAddress: string;
  lat: number;
  lng: number;
  locationPhone: string;
  patientFirstName: string;
  canChange: boolean;
};

const CODE = /^LUM-[2-9A-HJ-NP-Z]{6}$/;

/**
 * Cita por código + enlace privado. Sin el token correcto no devuelve nada.
 * Solo servidor: nunca se guarda en caché (son datos de una persona).
 */
export async function getAppointment(code: string, token: string | null): Promise<AppointmentView | null> {
  const normalized = code.trim().toUpperCase();
  if (!token || !CODE.test(normalized) || token.length < 20 || token.length > 100) return null;
  const db = createAdminClient();
  const { data, error } = await db.rpc("get_appointment_by_token", { p_code: normalized, p_token_hash: hashToken(token) });
  if (error || !data?.length) return null;
  const a = data[0] as {
    code: string;
    status: AppointmentStatus;
    starts_at: string;
    ends_at: string;
    service_id: string;
    service_name: string;
    dentist_id: string;
    dentist_name: string;
    location_id: string;
    location_name: string;
    location_address: string;
    patient_first_name: string;
    can_change: boolean;
  };
  const [{ data: service }, { data: dentist }, { data: location }] = await Promise.all([
    db.from("services").select("slug").eq("id", a.service_id).single(),
    db.from("dentists").select("slug").eq("id", a.dentist_id).single(),
    db.from("locations").select("slug, lat, lng, phone").eq("id", a.location_id).single(),
  ]);
  return {
    code: a.code,
    status: a.status,
    startsAt: a.starts_at,
    endsAt: a.ends_at,
    serviceName: a.service_name,
    serviceSlug: service?.slug ?? "",
    dentistName: a.dentist_name,
    dentistSlug: dentist?.slug ?? "",
    locationName: a.location_name,
    locationSlug: location?.slug ?? "",
    locationAddress: a.location_address,
    lat: location?.lat ?? 0,
    lng: location?.lng ?? 0,
    locationPhone: location?.phone ?? "",
    patientFirstName: a.patient_first_name,
    canChange: a.can_change,
  };
}
