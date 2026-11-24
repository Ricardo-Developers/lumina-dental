/**
 * Modelos GRATUITOS de OpenRouter (texto a texto). Archivo generado: no editar a mano.
 * Actualizar con `npm run ai:models`. Última actualización: 2026-11-24.
 *
 * reasoning: "off" responde directo · "default" razona salvo que se pida lo contrario
 * (el asistente lo desactiva) · "always" siempre razona (más lento, no va en el orden sugerido).
 */
export type AiModel = {
  id: string;
  name: string;
  contextLength: number;
  reasoning: "off" | "default" | "always";
  expires: string | null;
};

export const AI_MODELS_UPDATED = "2026-11-24";

export const AI_MODELS: AiModel[] = [
  {
    id: "google/gemma-4-31b-it:free",
    name: "Google: Gemma 4 31B",
    contextLength: 262144,
    reasoning: "off",
    expires: null,
  },
  {
    id: "google/gemma-4-26b-a4b-it:free",
    name: "Google: Gemma 4 26B A4B",
    contextLength: 262144,
    reasoning: "off",
    expires: null,
  },
  {
    id: "nvidia/nemotron-3.5-lightning:free",
    name: "NVIDIA: Nemotron 3.5 Lightning",
    contextLength: 1000000,
    reasoning: "off",
    expires: null,
  },
  {
    id: "nvidia/nemotron-3.5-super-vl:free",
    name: "NVIDIA: Nemotron 3.5 Super VL",
    contextLength: 1000000,
    reasoning: "off",
    expires: null,
  },
  {
    id: "dots-studio/dots-3-note-preview:free",
    name: "Dots Studio: Dots3-Note Preview",
    contextLength: 512000,
    reasoning: "off",
    expires: "2026-12-31",
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    name: "NVIDIA: Nemotron 3 Ultra",
    contextLength: 1000000,
    reasoning: "default",
    expires: null,
  },
  {
    id: "inclusionai/ling-3.2-flash:free",
    name: "inclusionAI: Ling 3.2 Flash",
    contextLength: 1048576,
    reasoning: "default",
    expires: null,
  },
  {
    id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    name: "NVIDIA: Nemotron 3 Nano Omni",
    contextLength: 256000,
    reasoning: "default",
    expires: null,
  },
  {
    id: "particle-ai/particle-1:free",
    name: "Particle AI: Particle-1",
    contextLength: 1048576,
    reasoning: "default",
    expires: null,
  },
  {
    id: "baidu/ernie-5.5-flash-preview:free",
    name: "Baidu: ERNIE-5.5-Flash-Preview",
    contextLength: 1024000,
    reasoning: "always",
    expires: null,
  },
  {
    id: "recursive/flint-v1.0:free",
    name: "Recursive: Flint",
    contextLength: 262144,
    reasoning: "always",
    expires: null,
  },
  {
    id: "openrouter/free",
    name: "Free Models Router",
    contextLength: 200000,
    reasoning: "off",
    expires: null,
  },
];

/** Orden sugerido si el panel no eligió otro: se prueba uno tras otro hasta que alguno responda. */
export const DEFAULT_AI_MODELS: string[] = [
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "openrouter/free",
];
