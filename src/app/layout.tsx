import "./globals.css";
import type { Metadata, Viewport } from "next";
import { DEFAULT_FONTS, FONT_OPTIONS, fontVariables } from "@/config/fonts";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteShell();
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3700"),
    title: { default: `${settings.name} · ${settings.tagline}`, template: `%s · ${settings.name}` },
    description: settings.description,
    applicationName: settings.name,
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
