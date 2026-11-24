import "server-only";
import type { Staff } from "@/lib/auth/staff";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Deja constancia de un cambio hecho desde el panel: quién, qué y sobre qué.
 * Solo el servidor escribe (la base no deja escribir al equipo directamente).
 * Si falla, no detiene la acción: el registro es secundario.
 */
export async function logActivity(staff: Staff, action: string, entity: string, entityId: string | null, details: Record<string, unknown> = {}) {
  try {
    await createAdminClient().from("activity_log").insert({ actor_id: staff.userId, action, entity, entity_id: entityId, details: { ...details, by: staff.fullName } });
  } catch {
    // sin registro, pero la acción principal ya se hizo
  }
}
