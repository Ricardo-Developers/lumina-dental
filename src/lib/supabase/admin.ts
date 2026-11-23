import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * Cliente con la CLAVE SECRETA: salta RLS. Solo para el servidor (acciones,
 * rutas API, scripts). "server-only" hace fallar la compilación si algún
 * componente del navegador intenta importarlo.
 */
export function createAdminClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) throw new Error("Falta configurar Supabase (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SECRET_KEY).");
  client = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
