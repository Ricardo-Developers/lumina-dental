import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** Enlace de gestión: el paciente recibe el token; la base guarda solo su huella (SHA-256). */
export function newManageToken(): { raw: string; hash: string } {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

/** "LUMINA:slot_unavailable" -> "slot_unavailable". Cualquier otro error -> null. */
export function luminaCode(message: string | undefined): string | null {
  const m = message?.match(/LUMINA:([a-z_]+)/);
  return m ? m[1]! : null;
}
