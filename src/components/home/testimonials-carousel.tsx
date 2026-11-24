"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { fill } from "@/lib/content/format";
import type { Testimonial } from "@/lib/content/home";
import type { HomeContent } from "@/lib/content/types";

/**
 * Testimonios en carrusel: tarjetas blancas sobre una franja de tono suave.
 * Desliza con el dedo (scroll-snap) o con las flechas; el contador dice en
 * cuál vas. No avanza solo (así no necesita botón de pausa).
 */
export function TestimonialsSection({ content, testimonials }: { content: HomeContent["testimonial"]; testimonials: Testimonial[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    // Medir es barato (dos lecturas); React ignora el estado si no cambió.
    const measure = () => {
      const first = el.firstElementChild as HTMLElement | null;
      if (!first) return;
      const step = first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      setAtEnd(end);
      setIndex(end ? testimonials.length - 1 : Math.min(testimonials.length - 1, Math.round(el.scrollLeft / step)));
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [testimonials.length]);

  const go = (dir: -1 | 1) => {
    const el = track.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const step = first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * step, behavior: reduce ? "auto" : "smooth" });
  };

  if (testimonials.length === 0) return null;

  return (
    <section aria-labelledby="inicio-testimonios" className="overflow-hidden bg-(--tint-3) py-(--section)">
      <div className="page-gutter">
        <h2 id="inicio-testimonios" data-reveal className="page-container max-w-[18ch] text-head leading-[1.05]">
          {content.heading}
        </h2>
      </div>

      <ul
        ref={track}
        data-reveal
        className="mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-(--gutter) px-(--gutter) pb-2 [scrollbar-width:none] md:mt-16 [&::-webkit-scrollbar]:hidden"
      >
        {testimonials.map((t) => (
          <li key={t.id} className="w-[min(86vw,30rem)] shrink-0 snap-start">
            <figure className="flex h-full flex-col justify-between gap-8 rounded-[1.25rem] bg-paper p-7 md:p-9">
              <blockquote>
                <p className="font-display text-[1.25rem] leading-snug md:text-[1.5rem]">“{t.quote}”</p>
              </blockquote>
              <figcaption>
                <span className="block font-medium">{t.author}</span>
                <span className="block text-small text-ink-soft">{t.context}</span>
              </figcaption>
            </figure>
          </li>
        ))}
        <li aria-hidden className="w-px shrink-0" />
      </ul>

      <div className="page-gutter mt-8">
        <div className="page-container flex items-center justify-between">
          <p className="tabular text-small text-ink-soft" aria-live="polite">
            {fill(content.counter, { n: index + 1, total: testimonials.length })}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={index === 0}
              aria-label={content.prevLabel}
              className="grid size-12 place-items-center rounded-full border border-line/40 transition-[background-color,transform] duration-(--dur-tap) hover:bg-paper active:scale-95 disabled:opacity-40"
            >
              <ArrowLeft aria-hidden className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              disabled={atEnd}
              aria-label={content.nextLabel}
              className="grid size-12 place-items-center rounded-full border border-line/40 transition-[background-color,transform] duration-(--dur-tap) hover:bg-paper active:scale-95 disabled:opacity-40"
            >
              <ArrowRight aria-hidden className="size-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
