import type { MetadataRoute } from "next";
import { getDentistCards } from "@/lib/content/home";
import { getPosts } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";
import { absoluteUrl } from "@/lib/seo";

const STATIC = ["/", "/servicios", "/equipo", "/sedes", "/precios", "/nosotros", "/blog", "/preguntas-frecuentes", "/urgencias", "/contacto", "/privacidad", "/terminos", "/aviso-medico"];

/** Mapa del sitio para buscadores: páginas fijas, tratamientos, equipo, sedes y artículos. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ services, locations }, dentists, posts] = await Promise.all([getSiteShell(), getDentistCards(), getPosts()]);
  return [
    ...STATIC.map((path) => ({ url: absoluteUrl(path), changeFrequency: "weekly" as const, priority: path === "/" ? 1 : 0.7 })),
    ...services.map((s) => ({ url: absoluteUrl(`/servicios/${s.slug}`), changeFrequency: "monthly" as const, priority: 0.8 })),
    ...dentists.map((d) => ({ url: absoluteUrl(`/equipo/${d.slug}`), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...locations.map((l) => ({ url: absoluteUrl(`/sedes/${l.slug}`), changeFrequency: "monthly" as const, priority: 0.8 })),
    ...posts.map((p) => ({ url: absoluteUrl(`/blog/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "yearly" as const, priority: 0.5 })),
  ];
}
