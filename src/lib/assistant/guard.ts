import { norm } from "./text";
import type { Knowledge } from "./types";

/**
 * Revisión de lo que escribe la IA. Aunque las instrucciones lo prohíben,
 * un modelo puede equivocarse: aquí se detecta y la respuesta se reemplaza.
 *  - price: un monto que no es un precio "desde" publicado por la clínica.
 *  - medical: nombres de medicamentos o dosis.
 *  - link: direcciones web (los enlaces van en botones, nunca en el texto).
 */
export type Violation = "price" | "medical" | "link";

const MONEY = /(?:usd|us\$|\$|s\/\.?|soles?|dolares?|d[oó]lares?)\s*(\d[\d.,]*(?:\s\d{3})*)|(\d[\d.,]*(?:\s\d{3})*)\s*(?:usd|soles?|d[oó]lares?)\b/gi;
const MEDICAL = /\b(amoxicilina|ibuprofeno|paracetamol|naproxeno|ketorolaco|diclofenaco|clindamicina|metronidazol|azitromicina|antibiotico|antibioticos|\d+\s?mg|miligramos|cada \d+ horas)\b/;
const LINK = /https?:\/\/|www\.|\b[a-z0-9-]+\.(com|pe|net|org|io)\b/i;

function toNumber(raw: string): number {
  // "1.900" o "1,900" (miles) y "1900.00" o "1900,50" (decimales)
  const s = raw.replace(/\s/g, "").replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", ".");
  return Number.parseFloat(s);
}

export function checkAnswer(text: string, kb: Knowledge): Violation | null {
  const allowed = new Set(kb.services.map((s) => s.priceFrom).filter((p): p is number => p !== null));
  for (const m of text.matchAll(MONEY)) {
    const value = toNumber(m[1] ?? m[2] ?? "");
    if (Number.isFinite(value) && !allowed.has(value)) return "price";
  }
  if (MEDICAL.test(norm(text))) return "medical";
  if (LINK.test(text.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, ""))) return "link";
  return null;
}
