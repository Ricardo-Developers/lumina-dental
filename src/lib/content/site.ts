import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { seedCategories, seedLocations, seedServices, seedSettings } from "@/seed/site";
import type { SiteShell } from "./types";

/** Etiqueta de caché del contenido global: el panel la invalida al guardar. */
export const SITE_TAG = "site";

/**
 * Contenido que comparten todas las páginas públicas (cabecera, pie, barra móvil).
 *
 * Fase 1: sale de la semilla. Fase 2: se leerá de Supabase con la clave
 * pública (solo tablas públicas, nunca citas ni pacientes). La firma no cambia,
 * así que los componentes no se tocan.
 */
/** Año actual para el pie. Se guarda en caché un día (no cambia más seguido). */
export async function getCurrentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function getSiteShell(): Promise<SiteShell> {
  "use cache";
  cacheLife("hours");
  cacheTag(SITE_TAG);

  return {
    settings: seedSettings,
    categories: [...seedCategories].sort((a, b) => a.order - b.order),
    services: [...seedServices].sort((a, b) => a.order - b.order),
    locations: [...seedLocations].sort((a, b) => a.order - b.order),
  };
}
