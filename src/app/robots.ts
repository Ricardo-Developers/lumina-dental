import type { MetadataRoute } from "next";
import { isDemo, siteUrl } from "@/lib/seo";

/** Qué pueden revisar los buscadores: todo lo público; nunca el panel ni la API. En demostración, nada. */
export default function robots(): MetadataRoute.Robots {
  if (isDemo()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/panel", "/api/", "/reservar/cita/", "/sistema"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
