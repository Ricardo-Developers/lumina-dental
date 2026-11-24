import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { AI_MODELS, DEFAULT_AI_MODELS } from "@/config/ai-models";
import { createAdminClient } from "@/lib/supabase/admin";

export const ASSISTANT_TAG = "assistant";

export type AssistantSettings = {
  enabled: boolean;
  aiEnabled: boolean;
  /** Modelos en el orden en que se prueban (solo los que siguen en la lista gratuita). */
  models: string[];
  dailyAiLimit: number;
};

const FALLBACK: AssistantSettings = { enabled: true, aiEnabled: true, models: DEFAULT_AI_MODELS, dailyAiLimit: 50 };

/** Configuración del asistente (Configuración > Asistente). Si la base falla, valores seguros. */
export async function getAssistantSettings(): Promise<AssistantSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(ASSISTANT_TAG);
  const { data, error } = await createAdminClient().from("assistant_settings").select("enabled, ai_enabled, models, daily_ai_limit").eq("id", 1).maybeSingle();
  if (error || !data) return FALLBACK;
  const known = new Set(AI_MODELS.map((m) => m.id));
  // Un modelo que dejó de ser gratuito (ya no está en la lista) se salta solo
  const models = (data.models as string[]).filter((id) => known.has(id));
  return {
    enabled: data.enabled,
    aiEnabled: data.ai_enabled,
    models: models.length ? models : DEFAULT_AI_MODELS,
    dailyAiLimit: data.daily_ai_limit,
  };
}

/** ¿Hay clave de OpenRouter en el servidor? (nunca se devuelve la clave) */
export function hasAiKey(): boolean {
  return !!process.env.OPENROUTER_API_KEY?.trim();
}
