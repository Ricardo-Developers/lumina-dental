import { DEFAULT_FONTS, FONT_OPTIONS, type FontKey } from "@/config/font-options";
import { isHex } from "@/lib/color/contrast";

/** Apariencia editable desde el panel (site_settings.theme). */
export type Theme = { brand: string; gold: string; fonts: { display: FontKey; text: FontKey }; logoPath: string | null };

export const DEFAULT_THEME: Theme = { brand: "#133621", gold: "#e9c85a", fonts: DEFAULT_FONTS, logoPath: null };

/** Tema guardado, completado con los valores de fábrica si falta algo o está mal. */
export function readTheme(raw: unknown): Theme {
  const t = (raw ?? {}) as Partial<Theme> & { fonts?: Partial<Theme["fonts"]> };
  const font = (k: unknown, d: FontKey): FontKey => (typeof k === "string" && k in FONT_OPTIONS ? (k as FontKey) : d);
  return {
    brand: typeof t.brand === "string" && isHex(t.brand) ? t.brand : DEFAULT_THEME.brand,
    gold: typeof t.gold === "string" && isHex(t.gold) ? t.gold : DEFAULT_THEME.gold,
    fonts: { display: font(t.fonts?.display, DEFAULT_FONTS.display), text: font(t.fonts?.text, DEFAULT_FONTS.text) },
    logoPath: typeof t.logoPath === "string" && t.logoPath ? t.logoPath : null,
  };
}

/** Variables CSS del tema para el elemento <html>. */
export function themeStyle(theme: Theme): React.CSSProperties {
  return {
    "--brand": theme.brand,
    "--gold": theme.gold,
    "--font-display": `var(${FONT_OPTIONS[theme.fonts.display].cssVar})`,
    "--font-text": `var(${FONT_OPTIONS[theme.fonts.text].cssVar})`,
  } as React.CSSProperties;
}
