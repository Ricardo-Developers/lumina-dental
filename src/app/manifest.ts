import type { MetadataRoute } from "next";
import { getSiteShell } from "@/lib/content/site";

/** Nombre, colores e íconos cuando alguien guarda el sitio en la pantalla de su teléfono. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { settings } = await getSiteShell();
  return {
    name: settings.name,
    short_name: settings.shortName,
    description: settings.description,
    lang: settings.locale,
    start_url: "/",
    display: "standalone",
    background_color: "#f3f4ef",
    theme_color: "#133621",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
