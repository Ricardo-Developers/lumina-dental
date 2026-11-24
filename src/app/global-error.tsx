"use client";

import { seedSitePages } from "@/seed/site-pages";

/**
 * Último recurso: si falla la plantilla principal, esta página reemplaza todo
 * (incluidos <html> y <body>), así que lleva sus propios estilos mínimos.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const content = seedSitePages.errores.error;
  return (
    <html lang="es-PE">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#f3f4ef", color: "#10231a", fontFamily: "Georgia, serif" }}>
        <main style={{ maxWidth: "36rem", padding: "2rem" }}>
          <h1 style={{ fontSize: "2.5rem", lineHeight: 1.1, margin: 0 }}>{content.title}</h1>
          <p style={{ fontFamily: "system-ui, sans-serif", lineHeight: 1.6, color: "#4a5a51" }}>{content.text}</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ marginTop: "1rem", minHeight: 48, padding: "0 1.75rem", border: 0, borderRadius: 999, background: "#133621", color: "#f3f4ef", font: "500 1rem system-ui, sans-serif", cursor: "pointer" }}
          >
            {content.retryLabel}
          </button>
        </main>
      </body>
    </html>
  );
}
