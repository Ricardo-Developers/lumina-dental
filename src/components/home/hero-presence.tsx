"use client";

import { useEffect } from "react";

/**
 * Marca la página mientras se recorre la portada en video
 * (html[data-hero-active]). Lo flotante, como el botón del asistente, se
 * aparta para no tapar la portada ni su enlace "Saltar la intro". Al llegar la
 * hoja que sube sobre la portada, o al salir del Inicio, la marca se quita.
 */
export function HeroPresence() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const update = () => {
      raf = 0;
      const cover = document.querySelector("[data-hero-cover]");
      const active = cover ? cover.getBoundingClientRect().top > window.innerHeight * 0.6 : false;
      if (active) root.setAttribute("data-hero-active", "");
      else root.removeAttribute("data-hero-active");
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.removeAttribute("data-hero-active");
    };
  }, []);
  return null;
}
