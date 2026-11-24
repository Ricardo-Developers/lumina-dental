import "server-only";
import { getSitePage } from "@/lib/content/pages";
import { hitSharedLimit } from "@/lib/security/rate-limit";
import { checkAnswer, type Violation } from "./guard";
import { getKnowledge } from "./knowledge";
import { streamCompletion } from "./openrouter";
import { buildMessages } from "./prompt";
import { actionsFor, answerByRules } from "./rules";
import { getAssistantSettings, hasAiKey } from "./settings";
import { norm } from "./text";
import type { AssistantTexts, ChatAction, ChatEvent, ChatMessage, Knowledge } from "./types";

/**
 * Decide quién responde, en este orden:
 *  1. Reglas (urgencias, horarios, precios, sedes, reservas…): al instante y sin IA.
 *  2. Respuesta guardada de la misma primera pregunta (mismo contenido del sitio).
 *  3. IA gratuita, revisada por `checkAnswer` antes y después de terminar.
 *  4. Modo básico: respuesta aproximada por reglas o derivar a una persona.
 */

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_MAX = 300;
const cache = new Map<string, { text: string; actions: ChatAction[]; at: number }>();

function remember(key: string, text: string, actions: ChatAction[]) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, { text, actions, at: Date.now() });
}

function recall(key: string) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit;
}

/** Respuesta segura cuando la IA se salió de las reglas. */
function safeReplacement(v: Violation, full: string, t: AssistantTexts): { text: string; actions?: ChatAction[] } {
  if (v === "price") return { text: t.answers.priceNote, actions: [{ kind: "link", label: t.actions.prices, href: "/precios" }, { kind: "link", label: t.actions.book, href: "/reservar" }] };
  if (v === "medical") return { text: t.answers.medical, actions: [{ kind: "link", label: t.actions.book, href: "/reservar" }] };
  const stripped = full.replace(/https?:\/\/\S+|www\.\S+/gi, "").replace(/\s{2,}/g, " ").trim();
  return { text: stripped || t.answers.fallback };
}

export async function* respond(history: ChatMessage[]): AsyncGenerator<ChatEvent> {
  const [texts, settings] = await Promise.all([getSitePage("asistente"), getAssistantSettings()]);
  const kb: Knowledge = await getKnowledge(texts);
  const question = history.at(-1)?.content ?? "";

  // 1. Reglas
  const rule = answerByRules(question, kb, texts);
  if (rule?.confident) {
    yield { t: "meta", source: "rules", actions: rule.actions };
    yield { t: "text", v: rule.text };
    yield { t: "done" };
    return;
  }

  // 2. Respuesta guardada (solo la primera pregunta: sin conversación previa que cambie el sentido)
  const firstQuestion = history.filter((m) => m.role === "user").length === 1;
  const cacheKey = `${kb.version}:${norm(question)}`;
  const cached = firstQuestion ? recall(cacheKey) : null;
  if (cached) {
    yield { t: "meta", source: "cache", actions: cached.actions };
    yield { t: "text", v: cached.text };
    yield { t: "done" };
    return;
  }

  // 3. IA
  const aiReady = settings.aiEnabled && hasAiKey() && settings.models.length > 0;
  if (aiReady && (await hitSharedLimit("assistant-ai-day", settings.dailyAiLimit, 86_400)) === "ok") {
    const result = await streamCompletion(settings.models, buildMessages(kb, history), { appName: kb.clinic.name });
    if (result.model) {
      const actions = actionsFor(question, kb, texts);
      yield { t: "meta", source: "ai", actions };
      let full = "";
      for await (const piece of result.text) {
        full += piece;
        // Durante la escritura: medicamentos y enlaces (los montos se revisan al final, completos)
        const early = checkAnswer(full, { ...kb, services: kb.services.map((s) => ({ ...s, priceFrom: null })) });
        if (early === "medical" || early === "link") {
          const safe = safeReplacement(early, full, texts);
          yield { t: "replace", v: safe.text, actions: safe.actions };
          yield { t: "done" };
          await result.text.return(undefined);
          return;
        }
        yield { t: "text", v: piece };
      }
      const final = full.trim() ? checkAnswer(full, kb) : null;
      if (!full.trim()) {
        // Se cortó antes de escribir algo útil
        yield { t: "replace", v: texts.answers.fallback, actions: [{ kind: "human" }, { kind: "whatsapp" }] };
      } else if (final) {
        const safe = safeReplacement(final, full, texts);
        yield { t: "replace", v: safe.text, actions: safe.actions };
      } else if (firstQuestion) {
        remember(cacheKey, full.trim(), actions);
      }
      yield { t: "done" };
      return;
    }
    console.warn("[asistente] ningún modelo respondió:", result.attempts.map((a) => `${a.model} (${a.reason})`).join(", "));
  }

  // 4. Modo básico
  if (rule) {
    yield { t: "meta", source: "basic", actions: rule.actions };
    yield { t: "text", v: rule.text };
  } else {
    yield { t: "meta", source: "basic", actions: [{ kind: "human" }, { kind: "whatsapp" }] };
    yield { t: "text", v: aiReady ? texts.answers.fallback : texts.basicMode };
  }
  yield { t: "done" };
}
