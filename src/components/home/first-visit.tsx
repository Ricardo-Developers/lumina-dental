"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VideoLoop } from "@/components/site/video-loop";
import type { HomeContent } from "@/lib/content/types";

/**
 * Tu primera visita: pasos numerados sobre una línea vertical; el paso
 * abierto muestra su descripción (acordeón accesible: botones con
 * aria-expanded, funciona con teclado). A la derecha, el clip del equipo.
 */
export function FirstVisitSection({ content }: { content: HomeContent["firstVisit"] }) {
  const [open, setOpen] = useState(0);
  const baseId = useId();

  return (
    <section aria-labelledby="inicio-visita" className="page-gutter py-(--section)">
      <div className="page-container grid items-center gap-12 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-6">
          <h2 id="inicio-visita" data-reveal className="max-w-[16ch] text-head leading-[1.05]">
            {content.heading}
          </h2>
          <p data-reveal className="mt-5 max-w-[44ch] text-ink-soft md:text-[1.125rem]">
            {content.text}
          </p>

          <ol data-reveal className="relative mt-10 space-y-2">
            {/* Línea que une los pasos */}
            <span aria-hidden className="absolute top-4 bottom-4 left-[0.9375rem] w-px bg-paper-3" />
            {content.steps.map((step, i) => {
              const isOpen = open === i;
              const panelId = `${baseId}-paso-${i}`;
              return (
                <li key={step.title} className="relative pl-12">
                  <span
                    aria-hidden
                    className={`absolute top-2 left-0 grid size-8 place-items-center rounded-full text-small font-medium transition-colors duration-(--dur-in) ${
                      isOpen ? "bg-brand text-brand-ink" : "bg-paper-3 text-ink"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(i)}
                    className="min-h-11 py-1.5 text-left font-display text-[1.5rem] leading-tight transition-colors duration-(--dur-tap) hover:text-brand"
                  >
                    {step.title}
                  </button>
                  <div
                    id={panelId}
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                    className="grid transition-[grid-template-rows] duration-(--dur-in) ease-(--ease-out)"
                    style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                  >
                    <p className="overflow-hidden pb-2 text-ink-soft">
                      <span className="block max-w-[46ch] pb-2">{step.text}</span>
                    </p>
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
            className="block w-full"
            style={{ aspectRatio: "4/5" }}
          />
        </div>
      </div>
    </section>
  );
}
