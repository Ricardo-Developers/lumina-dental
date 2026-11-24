import "server-only";
import { AI_MODELS } from "@/config/ai-models";
import { siteUrl } from "@/lib/seo";

/**
 * Conexión con OpenRouter (solo modelos gratuitos, solo desde el servidor:
 * la clave nunca llega al navegador). Se prueban los modelos en orden y se
 * usa el primero que empieza a responder; si uno falla o tarda, sigue el otro.
 */

type Msg = { role: "system" | "user" | "assistant"; content: string };
export type AiAttempt = { model: string; ok: boolean; reason?: string; ms: number };
export type AiStream = { model: string; text: AsyncGenerator<string>; attempts: AiAttempt[] };

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
/** Tiempo máximo hasta la primera palabra; después se prueba el siguiente modelo. */
const FIRST_TOKEN_MS = 12_000;
/** Tiempo máximo de una respuesta completa. */
const TOTAL_MS = 40_000;

function body(model: string, messages: Msg[], maxTokens: number, stream: boolean) {
  const info = AI_MODELS.find((m) => m.id === model);
  return JSON.stringify({
    model,
    messages,
    stream,
    // Los que siempre razonan gastan espacio pensando antes de escribir: se les da más margen
    max_tokens: info?.reasoning === "always" ? Math.max(maxTokens, 1500) : maxTokens,
    temperature: 0.3,
    // A todos se les pide NO razonar: la etiqueta de OpenRouter no es confiable (un modelo marcado
    // "responde directo" gastó todo el espacio pensando y no escribió nada). Si razonan igual, no se muestra.
    reasoning: info?.reasoning === "always" ? { exclude: true } : { enabled: false },
  });
}

function headers(appName: string): HeadersInit {
  return {
    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY?.trim() ?? ""}`,
    "Content-Type": "application/json",
    // Identifican la app en OpenRouter (opcional, sin datos del visitante)
    "HTTP-Referer": siteUrl(),
    "X-Title": appName,
  };
}

/** Lee el flujo de eventos (SSE) de OpenRouter y entrega solo el texto. */
async function* readDeltas(reader: ReadableStreamDefaultReader<Uint8Array>): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith("data:")) continue; // comentarios ": OPENROUTER PROCESSING"
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") return;
      let json: { error?: { message?: string }; choices?: { delta?: { content?: string | null } }[] };
      try {
        json = JSON.parse(payload);
      } catch {
        continue;
      }
      if (json.error) throw new Error(json.error.message ?? "error del modelo");
      const piece = json.choices?.[0]?.delta?.content;
      if (piece) yield piece;
    }
  }
}

export async function streamCompletion(models: string[], messages: Msg[], { maxTokens = 450, appName }: { maxTokens?: number; appName: string }): Promise<AiStream | { model: null; attempts: AiAttempt[] }> {
  const attempts: AiAttempt[] = [];
  for (const model of models) {
    const started = Date.now();
    const controller = new AbortController();
    let timer = setTimeout(() => controller.abort(), FIRST_TOKEN_MS);
    try {
      const res = await fetch(ENDPOINT, { method: "POST", headers: headers(appName), body: body(model, messages, maxTokens, true), signal: controller.signal, cache: "no-store" });
      if (!res.ok || !res.body) {
        attempts.push({ model, ok: false, reason: `HTTP ${res.status}`, ms: Date.now() - started });
        clearTimeout(timer);
        await res.body?.cancel().catch(() => {});
        continue;
      }
      const reader = res.body.getReader();
      const deltas = readDeltas(reader);
      // Muchos modelos empiezan con saltos de línea o espacios: se espera al primer texto real
      let lead = "";
      let ended = false;
      while (!lead.trim()) {
        const r = await deltas.next();
        if (r.done) {
          ended = true;
          break;
        }
        lead += r.value;
      }
      const first = { value: lead.trimStart() };
      if (ended && !first.value) {
        attempts.push({ model, ok: false, reason: "respuesta vacía", ms: Date.now() - started });
        clearTimeout(timer);
        await reader.cancel().catch(() => {});
        continue;
      }
      // Empezó a responder: este es el modelo. Desde aquí, tiempo total.
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(), TOTAL_MS);
      attempts.push({ model, ok: true, ms: Date.now() - started });
      const text = (async function* () {
        try {
          yield first.value;
          for await (const piece of deltas) yield piece;
        } catch {
          // Corte a mitad de respuesta: se entrega lo recibido
        } finally {
          clearTimeout(timer);
          await reader.cancel().catch(() => {});
        }
      })();
      return { model, text, attempts };
    } catch (e) {
      clearTimeout(timer);
      attempts.push({ model, ok: false, reason: controller.signal.aborted ? "sin respuesta a tiempo" : e instanceof Error ? e.message.slice(0, 120) : "error", ms: Date.now() - started });
    }
  }
  return { model: null, attempts };
}

/** Prueba rápida de un modelo (panel): ¿responde y cuánto tarda? */
export async function pingModel(model: string, appName: string): Promise<AiAttempt> {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: headers(appName),
      body: body(model, [{ role: "user", content: "Responde solo: hola" }], 300, false),
      signal: controller.signal,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as { error?: { message?: string }; choices?: { message?: { content?: string } }[] } | null;
    if (!res.ok || json?.error) return { model, ok: false, reason: json?.error?.message?.slice(0, 120) ?? `HTTP ${res.status}`, ms: Date.now() - started };
    const ok = !!json?.choices?.[0]?.message?.content?.trim();
    return { model, ok, reason: ok ? undefined : "respuesta vacía", ms: Date.now() - started };
  } catch {
    return { model, ok: false, reason: controller.signal.aborted ? "sin respuesta a tiempo" : "error de conexión", ms: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}
