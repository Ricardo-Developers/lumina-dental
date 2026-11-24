/**
 * Utilidades de SEO: URL pública del sitio y datos estructurados (JSON-LD,
 * la información que leen Google y otros buscadores).
 */

/** URL pública del sitio, sin barra final (NEXT_PUBLIC_SITE_URL en producción). */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3700").replace(/\/$/, "");
}

/** Convierte una ruta del sitio o de /public en una URL completa. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Serializa JSON-LD sin permitir que un texto cierre la etiqueta <script>. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
