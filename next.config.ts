import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

/**
 * Direcciones de esta computadora en la red local (wifi). En desarrollo, Next.js solo acepta
 * "localhost"; con esto el sitio también se puede abrir desde el celular en la misma red
 * (http://<dirección>:3700). Se leen al arrancar, así que sirve aunque cambie la red.
 */
const lanAddresses = isDev
  ? Object.values(networkInterfaces())
      .flat()
      .filter((n) => n && n.family === "IPv4" && !n.internal)
      .map((n) => n!.address)
  : [];

/**
 * Política de contenido: de dónde puede cargar cosas el navegador. Scripts y
 * estilos solo del propio sitio (Next.js necesita 'unsafe-inline' para sus
 * scripts de arranque), imágenes del sitio y de Supabase, mapa solo de
 * OpenStreetMap, y nadie puede incrustar este sitio en otro.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase}`.trim(),
  "font-src 'self' data:",
  "media-src 'self' blob:",
  `connect-src 'self' ${supabase} ${supabase.replace("https://", "wss://")}${isDev ? " ws: wss:" : ""}`.trim(),
  "frame-src https://www.openstreetmap.org",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
  // Demostración: ningún archivo del sitio (páginas, imágenes, /og) se indexa
  ...(process.env.DEMO_MODE === "1" ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  poweredByHeader: false,
  allowedDevOrigins: lanAddresses,
  // Fotos subidas desde el panel: el navegador las achica antes, así que 4 MB
  // sobra (Vercel no acepta más de 4,5 MB por petición)
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Imágenes subidas desde el panel (depósito público "media" de Supabase)
  images: supabase
    ? { remotePatterns: [{ protocol: "https", hostname: new URL(supabase).hostname, pathname: "/storage/v1/object/public/media/**" }] }
    : undefined,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
