"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VideoLoop } from "@/components/site/video-loop";
import type { HomeContent } from "@/lib/content/types";

/**
 * Cómo se comporta la sección según la pantalla:
 * - "pinned": computadora con movimiento permitido. La sección se queda fija
 *   y el scroll avanza los pasos del 1 al 4; la línea se llena a la par.
 * - "flow": teléfono y tablet. Sin fijar la pantalla: todos los textos
 *   visibles y cada paso se marca al pasar por la mitad de la pantalla.
 * - "static": movimiento reducido (y la primera carga, antes de medir).
 *   Acordeón que se abre con clic o teclado.
 */
type Mode = "static" | "flow" | "pinned";

const PINNED_QUERY = "(min-width: 1024px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
/** Altura de scroll que ocupa cada paso mientras la sección está fija. */
const STEP_SCROLL_SVH = 55;

export function FirstVisitSection({ content }: { content: HomeContent["firstVisit"] }) {
  const total = content.steps.length;
  const [mode, setMode] = useState<Mode>("static");
  const [active, setActive] = useState(0);
  const baseId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);

  // Elegir el modo y cambiarlo si cambia la pantalla o la preferencia
  useEffect(() => {
    const pinned = window.matchMedia(PINNED_QUERY);
    const reduced = window.matchMedia(REDUCED_QUERY);
    const pick = () => setMode(pinned.matches ? "pinned" : reduced.matches ? "static" : "flow");
    pick();
    pinned.addEventListener("change", pick);
    reduced.addEventListener("change", pick);
    return () => {
      pinned.removeEventListener("change", pick);
      reduced.removeEventListener("change", pick);
    };
  }, []);

  /** Avance de 0 a 1 dentro del tramo fijo. */
  const pinnedProgress = useCallback(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!section || !sticky) return 0;
    const top = parseFloat(getComputedStyle(sticky).top) || 0;
    const range = section.offsetHeight - sticky.offsetHeight;
    if (range <= 0) return 0;
    return Math.min(1, Math.max(0, (top - section.getBoundingClientRect().top) / range));
  }, []);

  // Seguir el scroll: paso activo y línea que se llena (la línea se escribe
  // directo en el estilo para no redibujar React en cada cuadro)
  useEffect(() => {
    if (mode === "static") {
      if (fillRef.current) fillRef.current.style.transform = "";
      return;
    }
    const measure = () => {
      let progress = 0;
      let step = 0;
      if (mode === "pinned") {
        progress = pinnedProgress();
        step = Math.min(total - 1, Math.floor(progress * total));
      } else {
        const items = listRef.current ? Array.from(listRef.current.children) : [];
        const line = window.innerHeight * 0.6;
        items.forEach((el, i) => {
          if (el.getBoundingClientRect().top < line) step = i;
        });
        const list = listRef.current?.getBoundingClientRect();
        progress = list ? Math.min(1, Math.max(0, (line - list.top) / list.height)) : 0;
      }
      setActive(step);
      if (fillRef.current) fillRef.current.style.transform = `scaleY(${progress})`;
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [mode, total, pinnedProgress]);

  /** En modo fijo, tocar un paso lleva el scroll hasta él (scroll y pasos siempre de acuerdo). */
  const goTo = (i: number) => {
    if (mode !== "pinned") {
      setActive(i);
      return;
    }
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!section || !sticky) return;
    const top = parseFloat(getComputedStyle(sticky).top) || 0;
    const range = section.offsetHeight - sticky.offsetHeight;
    const target = section.getBoundingClientRect().top + window.scrollY - top + ((i + 0.5) / total) * range;
    window.scrollTo({ top: target, behavior: "smooth" });
  };

  const pinned = mode === "pinned";

  return (
    <section
      ref={sectionRef}
      aria-labelledby="inicio-visita"
      className="page-gutter"
      style={pinned ? { height: `calc(100svh + ${total * STEP_SCROLL_SVH}svh)` } : undefined}
    >
      <div
        ref={stickyRef}
        className={
          pinned
            ? "sticky top-(--header-h) flex h-[calc(100svh-var(--header-h))] items-center"
            : "py-(--section)"
        }
      >
        <div className="page-container grid w-full items-center gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-6">
            <h2 id="inicio-visita" data-reveal className="max-w-[16ch] text-head leading-[1.05]">
              {content.heading}
            </h2>
            <p data-reveal className="mt-5 max-w-[44ch] text-ink-soft md:text-[1.125rem]">
              {content.text}
            </p>

            <ol ref={listRef} data-reveal className="relative mt-10 space-y-2">
              {/* Línea que une los pasos y su relleno, que avanza con el scroll */}
              <span aria-hidden className="absolute top-4 bottom-4 left-[0.9375rem] w-px overflow-hidden bg-paper-3">
                <span
                  ref={fillRef}
                  className={`absolute inset-0 origin-top bg-brand ${mode === "static" ? "scale-y-0" : ""}`}
                  style={{ transform: mode === "static" ? undefined : "scaleY(0)" }}
                />
              </span>
              {content.steps.map((step, i) => {
                const reached = mode === "static" ? i === active : i <= active;
                const open = mode === "flow" || i === active;
                const panelId = `${baseId}-paso-${i}`;
                const titleClass = `font-display text-[1.5rem] leading-tight transition-colors duration-(--dur-in) ${
                  reached ? "text-ink" : "text-ink-soft"
                }`;
                return (
                  <li key={step.title} className="relative pl-12">
                    <span
                      aria-hidden
                      className={`absolute top-2 left-0 grid size-8 place-items-center rounded-full text-small font-medium transition-[background-color,color,transform] duration-(--dur-in) ease-(--ease-out) ${
                        reached ? "scale-100 bg-brand text-brand-ink" : "scale-90 bg-paper-3 text-ink"
                      }`}
                    >
                      {i + 1}
                    </span>
                    {mode === "flow" ? (
                      <h3 className={`py-1.5 ${titleClass}`}>{step.title}</h3>
                    ) : (
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={panelId}
                        aria-current={pinned && i === active ? "step" : undefined}
                        onClick={() => goTo(i)}
                        className={`min-h-11 py-1.5 text-left hover:text-brand ${titleClass}`}
                      >
                        {step.title}
                      </button>
                    )}
                    <div
                      id={panelId}
                      aria-hidden={!open}
                      inert={!open}
                      className="grid transition-[grid-template-rows,opacity] duration-(--dur-in) ease-(--ease-out)"
                      style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <p className="max-w-[46ch] pt-1 pb-4 text-ink-soft">{step.text}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>

            <Button asChild size="lg" className="mt-10 gap-3 pr-2 pl-7">
              <Link href={content.cta.href}>
                {content.cta.label}
                <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white/15">
                  <ArrowUpRight className="size-4" />
                </span>
              </Link>
            </Button>
          </div>

          <div data-reveal className="overflow-hidden rounded-[1.25rem] md:col-span-5 md:col-start-8">
            <VideoLoop
              mp4={content.video.mp4}
              webm={content.video.webm}
              poster={content.video.poster}
              label={content.video.label}
              className="block max-h-[calc(100svh-var(--header-h)-4rem)] w-full object-cover"
              style={{ aspectRatio: "4/5" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
