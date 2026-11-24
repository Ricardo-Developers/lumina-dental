/**
 * Refresca la lista de modelos GRATUITOS de OpenRouter en src/config/ai-models.ts.
 *
 *   npm run ai:models
 *
 * Los modelos gratis cambian seguido (aparecen, vencen, se vuelven de pago).
 * La lista de OpenRouter es pública: no hace falta clave para consultarla.
 * Solo se guardan modelos de costo 0 que reciben y devuelven texto. El orden
 * sugerido pone primero los que responden sin "razonar" (más rápidos para un
 * chat) y deja `openrouter/free` (elige solo un modelo gratis) como último respaldo.
 * El orden real se elige en el panel: Configuración > Asistente.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

type ApiModel = {
  id: string;
  name: string;
  context_length: number;
  expiration_date: string | null;
  pricing?: { prompt?: string; completion?: string };
  architecture?: { input_modalities?: string[]; output_modalities?: string[] };
  reasoning?: { mandatory?: boolean; default_enabled?: boolean };
};

/** Familias que conviene probar primero (respuestas buenas en español y rápidas). */
const PREFERRED = [
  "google/gemma-4-31b",
  "google/gemma-4-26b",
  "nvidia/nemotron-3.5-lightning",
  "nvidia/nemotron-3.5-super",
  "nvidia/nemotron-3-ultra",
];
const ROUTER = "openrouter/free";
const MIN_CONTEXT = 32_000;
const DEFAULT_COUNT = 5;

async function main() {
  const res = await fetch("https://openrouter.ai/api/v1/models", {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`OpenRouter respondió ${res.status}`);
  const { data } = (await res.json()) as { data: ApiModel[] };

  const isFree = (m: ApiModel) =>
    m.id === ROUTER ||
    m.id.endsWith(":free") ||
    (Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0);
  const isText = (m: ApiModel) => {
    const out = m.architecture?.output_modalities ?? [];
    return (
      (m.architecture?.input_modalities ?? []).includes("text") &&
      out.length === 1 &&
      out[0] === "text"
    );
  };
  const notExpired = (m: ApiModel) =>
    !m.expiration_date || new Date(m.expiration_date) > new Date();

  const models = data
    .filter(
      (m) =>
        isFree(m) &&
        isText(m) &&
        notExpired(m) &&
        m.context_length >= MIN_CONTEXT &&
        !/\b1(\.\d)?b\b/i.test(m.id),
    )
    .map((m) => ({
      id: m.id,
      name: m.name.replace(/\s*\(free\)\s*$/i, "").trim(),
      contextLength: m.context_length,
      reasoning: (m.reasoning?.mandatory
        ? "always"
        : m.reasoning?.default_enabled
          ? "default"
          : "off") as "always" | "default" | "off",
      expires: m.expiration_date,
    }));

  const rank = (m: (typeof models)[number]) => {
    if (m.id === ROUTER) return 1_000;
    const fam = PREFERRED.findIndex((p) => m.id.startsWith(p));
    const speed =
      m.reasoning === "off" ? 0 : m.reasoning === "default" ? 100 : 200;
    return speed + (fam === -1 ? 50 : fam);
  };
  models.sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id));

  const defaults = [
    ...models
      .filter((m) => m.id !== ROUTER && m.reasoning !== "always")
      .slice(0, DEFAULT_COUNT - 1)
      .map((m) => m.id),
    ...(models.some((m) => m.id === ROUTER) ? [ROUTER] : []),
  ];
  const today = new Date().toISOString().slice(0, 10);

  const file = `/**
 * Modelos GRATUITOS de OpenRouter (texto a texto). Archivo generado: no editar a mano.
 * Actualizar con \`npm run ai:models\`. Última actualización: ${today}.
 *
 * reasoning: "off" responde directo · "default" razona salvo que se pida lo contrario
 * (el asistente lo desactiva) · "always" siempre razona (más lento, no va en el orden sugerido).
 */
export type AiModel = { id: string; name: string; contextLength: number; reasoning: "off" | "default" | "always"; expires: string | null };

export const AI_MODELS_UPDATED = "${today}";

export const AI_MODELS: AiModel[] = ${JSON.stringify(models, null, 2)};

/** Orden sugerido si el panel no eligió otro: se prueba uno tras otro hasta que alguno responda. */
export const DEFAULT_AI_MODELS: string[] = ${JSON.stringify(defaults, null, 2)};
`;

  writeFileSync(resolve(process.cwd(), "src/config/ai-models.ts"), file);
  console.log(
    `✓ ${models.length} modelos gratuitos guardados. Orden sugerido: ${defaults.join(" → ")}`,
  );
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
