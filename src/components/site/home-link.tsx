"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Enlace al Inicio. Si ya estás en el Inicio, sube hasta el principio (Next.js
 * no vuelve a cargar la página en la que ya estás, así que antes no pasaba nada).
 */
export function HomeLink({ className, children }: { className?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <Link
      href="/"
      className={className}
      onClick={(e) => {
        if (pathname !== "/" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }}
    >
      {children}
    </Link>
  );
}
