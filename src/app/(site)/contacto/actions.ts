"use server";

import { hitRateLimit } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { contactSchema, type ContactErrorCode, type ContactFields, type ContactState } from "@/lib/contact/schema";

const FIELDS: ContactFields[] = ["name", "phone", "email", "subject", "message"];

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

  const limit = await hitRateLimit("contact", 5, 600);
  if (limit === "error") return { status: "error", fieldErrors: {}, formError: "generic", values: raw };
  if (limit === "limited") return { status: "error", fieldErrors: {}, formError: "rate", values: raw };

  const db = createAdminClient();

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
