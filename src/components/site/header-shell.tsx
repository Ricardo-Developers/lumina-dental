"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Envoltura de la cabecera fija. Sobre la portada de Inicio es transparente
 * (la foto se ve detrás); fuera de ella es sólida y, al hacer scroll, lleva
 * una sombra suave para separarse del contenido.
 */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  const [overHero, setOverHero] = useState(pathname === "/");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      // Transparente solo mientras el VIDEO está bajo la cabecera (no la franja)
      const hero = document.querySelector("[data-hero-media]");
      const headerBottom = header.getBoundingClientRect().bottom;
      // ...y deja de serlo en cuanto la hoja que sube sobre la portada llega arriba
      const cover = document.querySelector("[data-hero-cover]");
      const covered = cover ? cover.getBoundingClientRect().top <= headerBottom : false;
      setOverHero(hero ? hero.getBoundingClientRect().bottom > headerBottom + 1 && !covered : false);
      setScrolled(window.scrollY > 4);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();

    // Alto real del aviso superior: la portada lo descuenta para no quedar cortada
    const announcement = document.querySelector<HTMLElement>("[data-announcement]");
    const root = document.documentElement;
    const ro = announcement
      ? new ResizeObserver(() => root.style.setProperty("--announce-h", `${announcement.offsetHeight}px`))
      : null;
    if (announcement && ro) ro.observe(announcement);
    else root.style.setProperty("--announce-h", "0px");

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  return (
    <header
      ref={ref}
      data-over-hero={overHero}
      data-scrolled={scrolled}
      className="sticky top-0 z-40 h-(--header-h) bg-paper text-ink transition-[background-color,box-shadow] duration-(--dur-in) ease-(--ease-out) data-[over-hero=true]:bg-transparent data-[over-hero=false]:data-[scrolled=true]:shadow-[0_12px_32px_-20px_rgb(8_18_13/0.35)]" /* taste-skill-ignore: cabecera fija que flota sobre el contenido */
    >
      {children}
    </header>
  );
}
