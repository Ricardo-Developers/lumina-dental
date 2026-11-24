import "./globals.css";
import type { Metadata, Viewport } from "next";
import { DEFAULT_FONTS, FONT_OPTIONS, fontVariables } from "@/config/fonts";
import { getSiteShell } from "@/lib/content/site";
import { siteUrl } from "@/lib/seo";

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
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // permite usar el área segura del iPhone (barra inferior)
  themeColor: "#f3f4ef",
};

const fontRoles = {
  "--font-display": `var(${FONT_OPTIONS[DEFAULT_FONTS.display].cssVar})`,
  "--font-text": `var(${FONT_OPTIONS[DEFAULT_FONTS.text].cssVar})`,
} as React.CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-PE" className={fontVariables} style={fontRoles}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
