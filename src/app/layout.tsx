import "./globals.css";
import { DEFAULT_FONTS, FONT_OPTIONS, fontVariables } from "@/config/fonts";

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
