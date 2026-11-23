import { existsSync } from "node:fs";
import path from "node:path";

/** Carga .env.local en process.env para los scripts (sin imprimir nada). */
export function loadEnv() {
  const file = path.resolve(import.meta.dirname, "..", ".env.local");
  if (existsSync(file)) process.loadEnvFile(file);
}
