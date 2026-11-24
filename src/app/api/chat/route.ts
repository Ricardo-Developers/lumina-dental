import { z } from "zod";
import { respond } from "@/lib/assistant/respond";
import { getAssistantSettings } from "@/lib/assistant/settings";
import { CHAT_LIMITS, type ChatEvent } from "@/lib/assistant/types";
import { hitRateLimit } from "@/lib/security/rate-limit";

/** La IA puede tardar: hasta 60 s por respuesta. */
export const maxDuration = 60;

const MAX_BODY_BYTES = 32_000;

const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        // Las respuestas anteriores pueden ser largas; las preguntas se limitan abajo
        content: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(40),
});

function ndjson(events: ChatEvent[] | AsyncGenerator<ChatEvent>, status = 200): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of events) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      } catch (e) {
        console.error("[asistente]", e instanceof Error ? e.message : e);
        controller.enqueue(encoder.encode(`${JSON.stringify({ t: "error", code: "generic" } satisfies ChatEvent)}\n`));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    status,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}

/**
 * Pregunta al asistente. Responde por partes (una línea JSON por evento) para
 * que el texto aparezca mientras se escribe. Nada de la conversación se guarda.
 */
export async function POST(request: Request): Promise<Response> {
  // Solo desde el propio sitio
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return new Response(null, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return ndjson([{ t: "error", code: "tooLong" }], 413);

  const settings = await getAssistantSettings();
  if (!settings.enabled) return new Response(null, { status: 404 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return ndjson([{ t: "error", code: "generic" }], 400);
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) return ndjson([{ t: "error", code: "generic" }], 400);

  const messages = parsed.data.messages.slice(-CHAT_LIMITS.history);
  const last = messages.at(-1)!;
  if (last.role !== "user") return ndjson([{ t: "error", code: "generic" }], 400);
  if (last.content.length > CHAT_LIMITS.messageChars) return ndjson([{ t: "error", code: "tooLong" }]);

  const limit = await hitRateLimit("chat", 30, 600);
  if (limit === "limited") return ndjson([{ t: "error", code: "rate" }], 429);
  if (limit === "error") return ndjson([{ t: "error", code: "generic" }], 503);

  return ndjson(respond(messages));
}
