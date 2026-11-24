"use server";

import { z } from "zod";
import { normalizePhone } from "@/lib/booking/phone";
import { getSitePage } from "@/lib/content/pages";
import { hitRateLimit } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { CHAT_LIMITS } from "./types";

export type HumanErrorField = "name" | "phone" | "consent";
export type HumanState =
  | { status: "idle" }
  | { status: "success"; name: string }
  | { status: "error"; fields: HumanErrorField[]; form?: "rate" | "generic" };

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .max(25)
    .refine((v) => normalizePhone(v).length >= 8),
  message: z.string().trim().max(CHAT_LIMITS.messageChars),
  consent: z.literal(true),
  // Preguntas que la persona hizo en el chat (se copian al mensaje para el equipo)
  questions: z.array(z.string().trim().max(CHAT_LIMITS.messageChars)).max(10),
});

/**
 * "Hablar con una persona": deja nombre y teléfono, y llega al panel como
 * mensaje (Mensajes) con lo que preguntó. Solo se guarda con su autorización.
 */
export async function requestHuman(input: unknown): Promise<HumanState> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fields = new Set<HumanErrorField>();
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "name" || key === "phone" || key === "consent") fields.add(key);
    }
    return { status: "error", fields: fields.size ? [...fields] : [], form: fields.size ? undefined : "generic" };
  }

  const limit = await hitRateLimit("chat-human", 3, 3600);
  if (limit !== "ok") return { status: "error", fields: [], form: limit === "limited" ? "rate" : "generic" };

  const v = parsed.data;
  const texts = await getSitePage("asistente");
  const transcript = v.questions.filter(Boolean);
  const body = [v.message, transcript.length ? `${texts.human.transcript}\n${transcript.map((q) => `• ${q}`).join("\n")}` : ""].filter(Boolean).join("\n\n");

  const { error } = await createAdminClient()
    .from("messages")
    .insert({ name: v.name, phone: v.phone, email: null, subject: texts.human.subject, body: body || texts.human.subject, source: "chat" });
  if (error) return { status: "error", fields: [], form: "generic" };

  return { status: "success", name: v.name.split(" ")[0] ?? v.name };
}
