/**
 * Lista de familias disponibles (datos simples, sin next/font): la pueden
 * importar rutas y funciones del servidor. Las fuentes se cargan en fonts.ts.
 */
/** Familias disponibles para elegir en el panel (clave guardada en la base de datos). */
export const FONT_OPTIONS = {
  "clash-grotesk": { label: "Clash Grotesk", cssVar: "--font-clash-grotesk" },
  satoshi: { label: "Satoshi", cssVar: "--font-satoshi" },
  newsreader: { label: "Newsreader", cssVar: "--font-newsreader" },
} as const;

export type FontKey = keyof typeof FONT_OPTIONS;

export const DEFAULT_FONTS: { display: FontKey; text: FontKey } = {
  display: "newsreader",
  text: "satoshi",
};
