import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

/** Dirección de la conexión, cifrada: sirve para limitar intentos sin guardar la IP real. */
async function clientKey(scope: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconocida";
  return `${scope}:${createHash("sha256").update(`lumina:${scope}:${ip}`).digest("hex").slice(0, 32)}`;
}

/**
 * Cuenta un intento de esta conexión en `scope` y dice si todavía está dentro
 * del límite (`limit` intentos cada `windowSeconds`). Si la base no responde,
 * devuelve "error" para que quien llama decida.
 */
export async function hitRateLimit(scope: string, limit: number, windowSeconds: number): Promise<"ok" | "limited" | "error"> {
  const { data, error } = await createAdminClient().rpc("hit_rate_limit", {
    p_key: await clientKey(scope),
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) return "error";
  return data === false ? "limited" : "ok";
}

/**
 * Límite compartido por todo el sitio (no por conexión), por ejemplo el tope
 * diario de respuestas con IA. Mismo contador de la base que `hitRateLimit`.
 */
export async function hitSharedLimit(key: string, limit: number, windowSeconds: number): Promise<"ok" | "limited" | "error"> {
  const { data, error } = await createAdminClient().rpc("hit_rate_limit", {
    p_key: `shared:${key}`,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) return "error";
  return data === false ? "limited" : "ok";
}
