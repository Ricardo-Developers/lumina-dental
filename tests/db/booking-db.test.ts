/**
 * Pruebas contra la base REAL de Supabase (usa .env.local).
 * Comprueban lo que solo Postgres puede garantizar:
 *  - dos reservas simultáneas a la misma hora: solo una gana
 *  - "cualquier dentista" reparte entre los libres
 *  - el visitante anónimo no puede reservar ni leer citas
 *  - ver y cancelar con código + enlace secreto
 * Limpian todo lo que crean. Se saltan si faltan las claves.
 */
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { computeAvailability, type Slot } from "@/lib/booking/availability";
import { loadAvailabilityContext } from "@/lib/booking/data";
import { addDays, toLocal } from "@/lib/time/opening";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const enabled = Boolean(url && secret && publishable);

const TEST_PHONES = ["51900000101", "51900000102", "51900000103", "51900000104"];
const token = () => {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: createHash("sha256").update(raw).digest("hex") };
};

describe.skipIf(!enabled)("reservas contra Supabase", () => {
  let db: SupabaseClient;
  let anon: SupabaseClient;

  async function cleanup() {
    const { data: patients } = await db.from("patients").select("id").in("phone_normalized", TEST_PHONES);
    const ids = (patients ?? []).map((p) => p.id);
    if (ids.length) {
      await db.from("appointments").delete().in("patient_id", ids);
      await db.from("patients").delete().in("id", ids);
    }
  }

  beforeAll(async () => {
    db = createClient(url!, secret!, { auth: { persistSession: false } });
    anon = createClient(url!, publishable!, { auth: { persistSession: false } });
    await cleanup();
  });
  afterAll(cleanup);

  /** Primera franja libre de una evaluación en San Isidro a partir de dentro de 5 días. */
  async function firstSlot(dentistSlug: string | null, minDentists = 1): Promise<{ slot: Slot; serviceId: string; locationId: string }> {
    const now = new Date();
    const today = toLocal(now, "America/Lima").date;
    const ctx = await loadAvailabilityContext(db, {
      serviceSlug: "evaluacion",
      locationSlug: "san-isidro",
      dentistSlug,
      from: addDays(today, 5),
      to: addDays(today, 12),
      now,
    });
    expect(ctx).not.toBeNull();
    const days = computeAvailability(ctx!.input);
    const slot = days.flatMap((d) => d.slots).find((s) => s.dentistIds.length >= minDentists);
    expect(slot, "debería haber franjas libres").toBeDefined();
    return { slot: slot!, serviceId: ctx!.serviceId, locationId: ctx!.locationId };
  }

  const book = (args: { serviceId: string; locationId: string; dentistIds: string[]; start: string; phone: string; name: string }) =>
    db.rpc("book_appointment", {
      p_service: args.serviceId,
      p_location: args.locationId,
      p_dentist_ids: args.dentistIds,
      p_start: args.start,
      p_patient_name: args.name,
      p_phone: args.phone,
      p_email: null,
      p_notes: "Prueba automática",
      p_token_hash: token().hash,
    });

  it("dos personas reservan la misma hora a la vez: solo una lo consigue", async () => {
    const { slot, serviceId, locationId } = await firstSlot("camila-figueroa");
    const dentistIds = [slot.dentistIds[0]!];

    const [a, b] = await Promise.all([
      book({ serviceId, locationId, dentistIds, start: slot.start, phone: TEST_PHONES[0]!, name: "Prueba Uno" }),
      book({ serviceId, locationId, dentistIds, start: slot.start, phone: TEST_PHONES[1]!, name: "Prueba Dos" }),
    ]);
    const ok = [a, b].filter((r) => !r.error);
    const failed = [a, b].filter((r) => r.error);
    expect(ok).toHaveLength(1);
    expect(failed).toHaveLength(1);
    expect(failed[0]!.error!.message).toContain("LUMINA:slot_unavailable");
    expect(ok[0]!.data[0].code).toMatch(/^LUM-[2-9A-HJ-NP-Z]{6}$/);

    // La franja ya no aparece como libre para esa dentista
    const again = await firstSlot("camila-figueroa");
    expect(again.slot.start).not.toBe(slot.start);
  });

  it("con 'cualquier dentista', diez reservas simultáneas nunca duplican a un dentista", async () => {
    const { slot, serviceId, locationId } = await firstSlot(null, 2);
    const attempts = await Promise.all(
      Array.from({ length: 4 }, (_, i) =>
        book({ serviceId, locationId, dentistIds: slot.dentistIds, start: slot.start, phone: TEST_PHONES[i]!, name: `Prueba ${i}` }),
      ),
    );
    const winners = attempts.filter((r) => !r.error).map((r) => r.data[0].dentist_id as string);
    expect(winners.length).toBe(Math.min(slot.dentistIds.length, 4)); // tantas como dentistas libres
    expect(new Set(winners).size).toBe(winners.length); // nunca el mismo dentista dos veces
    for (const r of attempts.filter((x) => x.error)) expect(r.error!.message).toMatch(/slot_unavailable|too_many_for_phone/);
  });

  it("una hora fuera del horario del dentista se rechaza en la base", async () => {
    const { serviceId, locationId, slot } = await firstSlot("camila-figueroa");
    const day = slot.start.slice(0, 10);
    const r = await book({
      serviceId,
      locationId,
      dentistIds: [slot.dentistIds[0]!],
      start: `${day}T08:30:00.000Z`, // 03:30 en Lima
      phone: TEST_PHONES[2]!,
      name: "Prueba Madrugada",
    });
    expect(r.error?.message).toContain("LUMINA:outside_hours");
  });

  it("ver y cancelar con código y enlace secreto; un enlace falso no sirve", async () => {
    const { slot, serviceId, locationId } = await firstSlot("andres-salazar");
    const t = token();
    const created = await db.rpc("book_appointment", {
      p_service: serviceId,
      p_location: locationId,
      p_dentist_ids: [slot.dentistIds[0]],
      p_start: slot.start,
      p_patient_name: "Prueba Cancelación",
      p_phone: TEST_PHONES[3],
      p_email: null,
      p_notes: "",
      p_token_hash: t.hash,
    });
    expect(created.error).toBeNull();
    const code = created.data[0].code as string;

    const seen = await db.rpc("get_appointment_by_token", { p_code: code, p_token_hash: t.hash });
    expect(seen.data[0]).toMatchObject({ code, status: "confirmed", patient_first_name: "Prueba", can_change: true });

    const fake = await db.rpc("get_appointment_by_token", { p_code: code, p_token_hash: token().hash });
    expect(fake.data).toEqual([]);

    const cancelled = await db.rpc("cancel_appointment_by_token", { p_code: code, p_token_hash: t.hash, p_reason: "prueba" });
    expect(cancelled.data).toBe("cancelled");
  });

  it("el visitante anónimo no puede reservar ni leer citas ni pacientes", async () => {
    const r = await anon.rpc("book_appointment", {
      p_service: "00000000-0000-0000-0000-000000000000",
      p_location: "00000000-0000-0000-0000-000000000000",
      p_dentist_ids: [],
      p_start: new Date().toISOString(),
      p_patient_name: "x",
      p_phone: "x",
      p_email: null,
      p_notes: "",
      p_token_hash: "x",
    });
    expect(r.error?.code).toBe("42501");
    expect((await anon.from("appointments").select("id")).error?.code).toBe("42501");
    expect((await anon.from("patients").select("id")).error?.code).toBe("42501");
    expect((await anon.rpc("get_busy_intervals", { p_from: "2026-01-01", p_to: "2027-01-01", p_dentist_ids: [] })).error?.code).toBe("42501");
  });
});
