"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const STAGGER_MS = 70;
const MAX_STEPS = 5;

/**
 * Activa las entradas al hacer scroll ([data-reveal]) de la página actual.
 *
 * - Sin JavaScript o con "movimiento reducido" no hace nada: todo se ve.
 * - Lo que ya está en pantalla al cargar se marca como visible al instante
 *   (sin parpadeo); lo demás aparece una sola vez al entrar en pantalla.
 * - Dentro de cada sección los elementos se escalonan cada 70 ms.
 * - Espera a que la página termine de cargar y el navegador quede libre:
 *   tocar el HTML antes de que React lo "hidrate" provoca errores.
 */
export function RevealController() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      delete root.dataset.motion;
      return;
    }

    let pending: HTMLElement[] = [];
    let raf = 0;
    let onScroll = () => {};
    let idleId = 0;
    let cancelled = false;

    const start = () => {
      if (cancelled) return;
      const elements = [...document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed])")];

      // Escalonado: posición del elemento dentro de su sección
      const counters = new Map<Element, number>();
      for (const el of elements) {
        const group = el.closest("section, footer") ?? document.body;
        const i = counters.get(group) ?? 0;
        counters.set(group, i + 1);
        el.style.setProperty("--reveal-delay", `${Math.min(i, MAX_STEPS) * STAGGER_MS}ms`);
      }

      // Lo que ya se ve: visible de inmediato, sin animación
      for (const el of elements) {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          el.style.setProperty("--reveal-delay", "0ms");
          el.dataset.revealed = "";
        }
      }

      root.dataset.motion = "on";

      // Revela lo que entra en pantalla Y lo que ya quedó arriba: si el
      // visitante salta (Fin, un enlace interno, restaurar la posición),
      // nada puede quedarse invisible.
      pending = elements.filter((el) => !("revealed" in el.dataset));
      const check = () => {
        raf = 0;
        const limit = window.innerHeight * 0.88;
        pending = pending.filter((el) => {
          if (el.getBoundingClientRect().top < limit) {
            el.dataset.revealed = "";
            return false;
          }
          return true;
        });
        if (pending.length === 0) window.removeEventListener("scroll", onScroll);
      };
      onScroll = () => {
        if (!raf) raf = requestAnimationFrame(check);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      check();
    };

    const schedule = () => {
      idleId = window.requestIdleCallback
        ? window.requestIdleCallback(start, { timeout: 1500 })
        : window.setTimeout(start, 300);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      window.cancelIdleCallback?.(idleId);
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  return null;
}
