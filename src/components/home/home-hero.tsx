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
 * Portada: "Small name, open sky". El consultorio a pantalla completa; el
 * titular abajo a la izquierda; la frase, la próxima hora libre y la acción
 * abajo a la derecha. Texto en tinta oscura (la imagen es luminosa: el
 * blanco no alcanza contraste AA) con un velo claro solo bajo el texto.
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
        <div className="sticky top-0 h-svh overflow-hidden bg-paper-2">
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

          {/* Velos claros neutros: solo donde hay texto (arriba la cabecera, abajo el titular) */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-linear-to-b from-paper/70 to-transparent" /* taste-skill-ignore: velo neutro bajo texto sobre foto */ />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[66%] bg-linear-to-t from-paper/94 via-paper/72 to-transparent md:h-[62%]" /* taste-skill-ignore: velo neutro bajo texto sobre foto */ />

          <div className="page-gutter absolute inset-x-0 bottom-0 grid gap-6 pb-[calc(var(--mobile-bar)+env(safe-area-inset-bottom)+var(--announce-h)+1.25rem)] md:grid-cols-12 md:items-end md:gap-8 md:pb-[calc(var(--announce-h)+2.5rem)] lg:pb-[calc(var(--announce-h)+3rem)]">
            <h1
              id="portada-titulo"
              className="max-w-[13ch] font-display text-[clamp(2.125rem,8.6vw,3rem)] leading-[0.98] tracking-[-0.035em] text-ink md:col-span-7 md:max-w-[14ch] md:text-[clamp(3rem,5.2vw,5.5rem)]"
            >
              {content.title}
            </h1>
            <div className="flex flex-col items-start gap-4 md:col-span-5 md:items-end md:text-right">
              <p className="max-w-[36ch] text-body leading-snug text-ink">{content.subtitle}</p>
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
      </section>
      <div id="tras-portada" tabIndex={-1} className="outline-none" />
    </>
  );
}
