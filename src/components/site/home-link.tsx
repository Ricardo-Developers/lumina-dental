"use client";

import Link from "next/link";

/**
 * Enlace al Inicio. Si ya estás en el Inicio, sube hasta el principio (Next.js
 * no vuelve a cargar la página en la que ya estás, así que antes no pasaba nada).
 * La página actual se mira al hacer clic, no al dibujar: así no bloquea las
 * páginas que se generan de antemano.
 */
export function HomeLink({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <Link
      href="/"
      className={className}
      onClick={(e) => {
        if (window.location.pathname !== "/" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }}
    >
      {children}
    </Link>
  );
}
