"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { contactSchema, type ContactErrorCode, type ContactFields, type ContactState } from "@/lib/contact/schema";

const FIELDS: ContactFields[] = ["name", "phone", "email", "subject", "message"];

/** Dirección de la conexión, cifrada: sirve para el límite de envíos sin guardar la IP real. */
async function clientKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconocida";
  return createHash("sha256").update(`lumina-contacto:${ip}`).digest("hex").slice(0, 32);
}

/** Guarda un mensaje del formulario de contacto (validado y con límite de envíos). */
export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const raw = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")])) as Record<ContactFields, string>;

  // Campo trampa: invisible para personas; si viene lleno, es un programa automático.
  if (String(formData.get("company") ?? "") !== "") return { status: "success", name: raw.name.trim() };

  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<ContactFields, ContactErrorCode>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as ContactFields | undefined;
      if (field && !fieldErrors[field]) fieldErrors[field] = issue.message as ContactErrorCode;
    }
    return { status: "error", fieldErrors, values: raw };
  }

  const db = createAdminClient();
  const allowed = await db.rpc("hit_rate_limit", { p_key: `contact:${await clientKey()}`, p_limit: 5, p_window_seconds: 600 });
  if (allowed.error) return { status: "error", fieldErrors: {}, formError: "generic", values: raw };
  if (allowed.data === false) return { status: "error", fieldErrors: {}, formError: "rate", values: raw };

  const v = parsed.data;
  const { error } = await db.from("messages").insert({
    name: v.name,
    phone: v.phone || null,
    email: v.email || null,
    subject: v.subject,
    body: v.message,
    source: "contact",
  });
  if (error) return { status: "error", fieldErrors: {}, formError: "generic", values: raw };

  return { status: "success", name: v.name.split(" ")[0] ?? v.name };
}
