import "./globals.css";
import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/config/fonts";
import { themeStyle } from "@/lib/content/theme";
import { getSiteShell } from "@/lib/content/site";
import { isDemo, siteUrl } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteShell();
  const title = `${settings.name} · ${settings.tagline}`;
  const image = { url: "/og", width: 1200, height: 630, alt: title };
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s · ${settings.name}` },
    description: settings.description,
    applicationName: settings.name,
    // Cada página interior define su ruta canónica; Inicio usa la raíz
    alternates: { canonical: "/" },
    openGraph: { type: "website", siteName: settings.name, locale: settings.locale.replace("-", "_"), title, description: settings.description, images: [image] },
    twitter: { card: "summary_large_image", title, description: settings.description, images: [image.url] },
    formatDetection: { telephone: false },
    // Demostración: visible por enlace, pero fuera de Google
    ...(isDemo() ? { robots: { index: false, follow: false } } : {}),
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // permite usar el área segura del iPhone (barra inferior)
  // En Android el teclado achica la pantalla (como en iPhone): el campo del chat no queda tapado
  interactiveWidget: "resizes-content",
  themeColor: "#f3f4ef",
};

/** Colores y letras elegidos en el panel (Datos y apariencia). */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { theme } = await getSiteShell();
  return (
    <html lang="es-PE" className={fontVariables} style={themeStyle(theme)}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
