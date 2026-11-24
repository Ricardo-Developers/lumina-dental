import type { SitePages } from "@/lib/content/page-types";
import type { ContactInfo } from "@/lib/content/types";

/** Textos editables del asistente (página "asistente"). */
export type AssistantTexts = SitePages["asistente"];

export type ChatRole = "user" | "assistant";
export type ChatMessage = { role: ChatRole; content: string };

/**
 * Botones que acompañan una respuesta. "call", "whatsapp" y "human" no llevan
 * texto: el navegador usa las etiquetas del sitio (siempre editables).
 */
export type ChatAction =
  | { kind: "link"; label: string; href: string }
  | { kind: "call" }
  | { kind: "whatsapp" }
  | { kind: "human" }
  | { kind: "reply"; label: string };

/** De dónde salió la respuesta: reglas, IA, una respuesta guardada o el modo básico. */
export type ChatSource = "rules" | "ai" | "cache" | "basic";

/** Eventos que el servidor envía, uno por línea (NDJSON). */
export type ChatEvent =
  | { t: "meta"; source: ChatSource; actions: ChatAction[] }
  | { t: "text"; v: string }
  | { t: "replace"; v: string; actions?: ChatAction[] }
  | { t: "done" }
  | { t: "error"; code: "rate" | "generic" | "tooLong" };

export const CHAT_LIMITS = {
  /** Largo máximo de cada pregunta del visitante. */
  messageChars: 500,
  /** Mensajes anteriores que se envían como contexto. */
  history: 8,
} as const;

/** Lo que el asistente sabe de la clínica. Sale de la base (lo mismo que muestra el sitio). */
export type Knowledge = {
  clinic: { name: string; locale: string; currency: string; timezone: string };
  contact: ContactInfo;
  services: {
    slug: string;
    name: string;
    summary: string;
    category: string;
    durationMinutes: number;
    priceFrom: number | null;
    /** Precio ya formateado ("USD 60") o null si se cotiza tras evaluar. */
    priceLabel: string | null;
  }[];
  locations: {
    slug: string;
    name: string;
    district: string;
    address: string;
    reference: string;
    phoneDisplay: string;
    /** "Lunes a viernes: 09:00 a 20:00" */
    hours: string[];
    /** Cierres próximos ya redactados con el texto del panel. */
    closures: string[];
  }[];
  faqs: { question: string; answer: string }[];
  payments: { title: string; text: string }[];
  emergency: { steps: { title: string; text: string }[]; warning: string[] };
  /** Cambia cuando cambia el contenido: invalida las respuestas guardadas. */
  version: string;
};
