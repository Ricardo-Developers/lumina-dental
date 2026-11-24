import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

/** Qué pueden revisar los buscadores: todo lo público; nunca el panel ni la API. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/panel", "/api/", "/reservar/cita/", "/sistema"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
