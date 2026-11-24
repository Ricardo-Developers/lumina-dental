/**
 * Herramientas de texto para entender preguntas en español sin IA:
 * minúsculas, sin tildes ni signos, y una "raíz" corta para que
 * "implante" e "implantes" o "limpiar" y "limpieza" coincidan.
 */

export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokens(s: string): string[] {
  const n = norm(s);
  return n ? n.split(" ") : [];
}

export function stem(word: string): string {
  return word.length > 5 ? word.slice(0, 5) : word;
}

/** Palabras que no ayudan a distinguir una pregunta de otra. */
const STOP = new Set(
  "a al algo alguna alguno ante como con cual cuales cuando de del donde el ella en era es esa ese esta este estan esto hay la las le les lo los me mi mis muy no nos o para pero por que se si sin sobre su sus te tengo tiene tienen tu tus un una uno unos y ya yo puedo quiero hacer hace saber favor hola buenas dias tardes noches gracias usted ustedes".split(" "),
);

/** Raíces significativas de un texto (sin palabras vacías ni palabras de 1 a 2 letras). */
export function keyStems(s: string): Set<string> {
  return new Set(tokens(s).filter((w) => w.length > 2 && !STOP.has(w)).map(stem));
}

/** Busca alguna de las expresiones (ya normalizadas) dentro del texto normalizado, como palabras completas. */
export function hasAny(normalized: string, patterns: RegExp): boolean {
  return patterns.test(` ${normalized} `);
}
