import Link from "next/link";
import { Suspense } from "react";
import { ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroManifest from "@/config/hero-manifest.json";
import { getNextSlots } from "@/lib/booking/next-slot";
import type { HomeContent, SiteSettings } from "@/lib/content/types";
import { HeroSequence } from "./hero-sequence";
import { NextSlotLine } from "./next-slot-line";

const first = (set: { path: string }) => `${set.path}/0001.webp`;

async function NextSlotData({ serviceSlug, settings }: { serviceSlug: string; settings: SiteSettings }) {
  const slots = await getNextSlots(serviceSlug);
  return <NextSlotLine slot={slots[0] ?? null} serviceSlug={serviceSlug} timeZone={settings.timezone} labels={settings.labels} />;
}

/**
 * Portada luminosa: el consultorio en video, nítido y sin velos, arriba; abajo
 * una franja sólida color esmalte con el titular grande a la izquierda y la
 * próxima hora libre y la acción a la derecha (como el pie de foto de una
 * revista). La franja da el contraste; la foto no se toca.
 */
export function HomeHero({ content, settings }: { content: HomeContent["hero"]; settings: SiteSettings }) {
  const { desktop, mobile } = heroManifest;

  return (
    <>
      <section
        id="portada"
        data-hero
        aria-labelledby="portada-titulo"
        className="relative -mt-(--header-h) h-svh"
      >
        <div className="sticky top-0 flex h-svh flex-col overflow-hidden bg-paper">
          {/* Video nítido, sin velos: arriba, a todo el ancho */}
          <div data-hero-media className="relative min-h-0 flex-1 overflow-hidden bg-paper-2">
            {/* Primer fotograma: imagen prioritaria (LCP). Vertical en teléfono, horizontal en el resto. */}
            <picture>
              <source media="(max-aspect-ratio: 4/5)" srcSet={first(mobile)} width={mobile.width} height={mobile.height} />
              <img
                src={first(desktop)}
                width={desktop.width}
                height={desktop.height}
                alt={content.imageAlt}
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 size-full object-cover"
                style={{ backgroundImage: `url(${desktop.blurDataURL})`, backgroundSize: "cover" }}
              />
            </picture>
            <HeroSequence desktop={desktop} mobile={mobile} lengthDesktop={2} lengthMobile={1.8} />
          </div>

          {/* Franja sólida color esmalte: el titular como el pie de foto de una revista */}
          <div className="page-gutter shrink-0 bg-paper pt-6 pb-[calc(var(--mobile-bar)+env(safe-area-inset-bottom)+var(--announce-h)+1rem)] md:pt-8 md:pb-[calc(var(--announce-h)+2rem)] lg:pt-10 lg:pb-[calc(var(--announce-h)+2.5rem)]">
            <div className="page-container grid gap-5 md:grid-cols-12 md:items-end md:gap-8">
              <h1
                id="portada-titulo"
                className="hero-rise max-w-[13ch] font-display text-[clamp(2.25rem,9vw,3.25rem)] leading-[0.95] tracking-[-0.04em] text-ink md:col-span-8 md:max-w-[16ch] md:text-[clamp(3.25rem,6.2vw,7.5rem)]"
              >
                {content.title}
              </h1>
              <div
                className="hero-rise flex flex-col items-start gap-3 md:col-span-4 md:items-end md:gap-4 md:pb-2 md:text-right"
                style={{ "--rise-delay": "200ms" } as React.CSSProperties}
              >
                <p className="hidden max-w-[34ch] text-body leading-snug text-ink-soft md:block">{content.subtitle}</p>
                <Suspense fallback={<span className="block min-h-11" aria-hidden />}>
                  <NextSlotData serviceSlug={content.nextSlotService} settings={settings} />
                </Suspense>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 md:justify-end">
                  <Button asChild size="lg">
                    <Link href="/reservar">{settings.labels.book}</Link>
                  </Button>
                  <a
                    href="#tras-portada"
                    className="inline-flex min-h-11 items-center gap-1.5 text-small font-medium text-ink underline-offset-4 hover:underline"
                  >
                    {content.skipLabel} <ArrowDown aria-hidden className="size-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div id="tras-portada" tabIndex={-1} className="outline-none" />
    </>
  );
}
