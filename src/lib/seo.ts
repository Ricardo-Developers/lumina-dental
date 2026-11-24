/**
 * Utilidades de SEO: URL pública del sitio y datos estructurados (JSON-LD,
 * la información que leen Google y otros buscadores).
 */

/**
 * Modo demostración (DEMO_MODE=1 en el hosting): el sitio se puede visitar, pero los buscadores
 * no lo indexan. Sirve para mostrar un modelo (como Lumina) sin que aparezca en Google.
 */
export function isDemo(): boolean {
  return process.env.DEMO_MODE === "1";
}

/**
 * URL pública del sitio, sin barra final. En orden: NEXT_PUBLIC_SITE_URL (dominio propio), la
 * dirección de producción que Vercel entrega sola (VERCEL_PROJECT_PRODUCTION_URL) o la local.
 */
export function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3700");
  return url.replace(/\/$/, "");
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

type OgInput = {
  title: string;
  description: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
};

/**
 * Tarjeta al compartir de una página. Next.js reemplaza (no combina) la de la
 * raíz, así que aquí se repiten nombre del sitio, idioma e imagen.
 */
export function openGraphFor(settings: { name: string; locale: string }, input: OgInput) {
  return {
    siteName: settings.name,
    locale: settings.locale.replace("-", "_"),
    type: input.type ?? "website",
    title: input.title,
    description: input.description,
    ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}),
    ...(input.modifiedTime ? { modifiedTime: input.modifiedTime } : {}),
    images: [{ url: "/og", width: 1200, height: 630, alt: `${input.title} · ${settings.name}` }],
  };
}

/** Metadatos completos de una página: título, descripción, ruta canónica y tarjeta al compartir. */
export function pageMetadata(
  settings: { name: string; locale: string },
  { title, description, path }: { title: string; description: string; path: string },
) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...openGraphFor(settings, { title, description }), url: path },
    twitter: { card: "summary_large_image" as const, title, description, images: ["/og"] },
  };
}
