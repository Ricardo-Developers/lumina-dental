import { Newsreader } from "next/font/google";
import localFont from "next/font/local";

/**
 * Fuentes alojadas en el proyecto (src/fonts, licencia en src/fonts/LICENCIAS.md).
 * next/font genera las @font-face, evita saltos de diseño y no pide nada a
 * servidores externos. Cada familia expone una variable CSS; la base de datos
 * decide qué variable se usa como "display" y cuál como "texto".
 */
export const clashGrotesk = localFont({
  src: [
    { path: "../fonts/clash-grotesk-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/clash-grotesk-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/clash-grotesk-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-clash-grotesk",
  display: "swap",
  // Opción del panel, no de la marca: no se precarga (solo se descarga si el tema la usa)
  preload: false,
  fallback: ["system-ui", "sans-serif"],
});

export const satoshi = localFont({
  src: [
    { path: "../fonts/satoshi-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/satoshi-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/satoshi-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-satoshi",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

/**
 * Serifa editorial de todos los titulares (Google Fonts, licencia SIL OFL). next/font la descarga al compilar y la sirve desde el propio sitio.
 */
export const newsreader = Newsreader({
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

export { DEFAULT_FONTS, FONT_OPTIONS, type FontKey } from "./font-options";

export const fontVariables = `${clashGrotesk.variable} ${satoshi.variable} ${newsreader.variable}`;
