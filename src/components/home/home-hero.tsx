import Link from "next/link";
import { Suspense } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroManifest from "@/config/hero-manifest.json";
import { getNextSlots } from "@/lib/booking/next-slot";
import type { HeroChapter, HomeContent, SiteSettings } from "@/lib/content/types";
import { HeroPresence } from "./hero-presence";
import { HeroSequence } from "./hero-sequence";
import { NextSlotLine } from "./next-slot-line";

const first = (set: { path: string }) => `${set.path}/0001.webp`;

async function NextSlotData({ serviceSlug, settings }: { serviceSlug: string; settings: SiteSettings }) {
  const slots = await getNextSlots(serviceSlug);
  return <NextSlotLine slot={slots[0] ?? null} serviceSlug={serviceSlug} timeZone={settings.timezone} labels={settings.labels} />;
}

function Chapter({
  chapter,
  index,
  serviceSlug,
  settings,
}: {
  chapter: HeroChapter;
  index: number;
  serviceSlug: string;
  settings: SiteSettings;
}) {
  const Title = index === 0 ? "h1" : "p";
  const active = index === 0;
  const rise = (delay: number) =>
    index === 0 ? { className: "hero-rise ", style: { "--rise-delay": `${delay}ms` } as React.CSSProperties } : { className: "", style: undefined };

  return (
    <div
      data-chapter={index}
      data-active={active ? "" : undefined}
      inert={!active}
      aria-hidden={!active}
      className="hero-chapter flex max-w-[58rem] flex-col items-start [grid-area:1/1]"
    >
      <Title
        id={index === 0 ? "portada-titulo" : undefined}
        className={`${rise(80).className}font-display text-[clamp(2.125rem,8.8vw,3.5rem)] leading-[1.02] text-balance font-normal tracking-[-0.02em] text-ink md:text-[clamp(3.25rem,5.4vw,6rem)]`}
        style={rise(80).style}
      >
        {chapter.title}
      </Title>
      <p
        className={`${rise(160).className}mt-5 max-w-[34ch] text-body leading-snug text-ink md:mt-7 md:text-[1.25rem]`}
        style={rise(160).style}
      >
        {chapter.text}
      </p>

      {chapter.showNextSlot ? (
        <div className="mt-5">
          <Suspense fallback={<span className="block min-h-11" aria-hidden />}>
            <NextSlotData serviceSlug={serviceSlug} settings={settings} />
          </Suspense>
        </div>
      ) : null}

      {chapter.primary || chapter.secondary ? (
        <div className={`${rise(280).className}mt-7 flex flex-wrap items-center gap-3 md:mt-9`} style={rise(280).style}>
          {chapter.primary ? (
            <Button asChild size="lg" className="gap-3 pr-2 pl-7">
              <Link href={chapter.primary.href}>
                {chapter.primary.label}
                <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white/15">
                  <ArrowUpRight className="size-4" />
                </span>
              </Link>
            </Button>
          ) : null}
          {chapter.secondary ? (
            <Button asChild size="lg" variant="light" className="bg-white px-7 hover:bg-paper">
              <Link href={chapter.secondary.href}>{chapter.secondary.label}</Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Portada: el consultorio en video a pantalla completa, controlado por el
 * scroll, y capítulos de texto que cambian mientras avanza (como una película
 * con subtítulos). Un velo claro solo del lado del texto da el contraste.
 * Sin JavaScript o con movimiento reducido se ve el primer capítulo.
 */
export function HomeHero({ content, settings }: { content: HomeContent["hero"]; settings: SiteSettings }) {
  const { desktop, mobile } = heroManifest;
  const chapters = content.chapters.slice(0, 4);

  return (
    <>
      <section id="portada" data-hero aria-labelledby="portada-titulo" className="relative -mt-(--header-h) h-svh [overflow-anchor:none]">
        <HeroPresence />
        <div data-hero-media className="sticky top-0 h-svh overflow-hidden bg-paper-2">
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
          <HeroSequence desktop={desktop} mobile={mobile} chapters={chapters.length} lengthDesktop={3} lengthMobile={2.6} overlap={1} />

          {/* Velo claro neutro solo del lado del texto (izquierda; abajo en teléfono) */}
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 hidden w-[72%] bg-linear-to-r from-paper/92 from-30% via-paper/60 to-transparent md:block" /* taste-skill-ignore: velo neutro bajo texto sobre foto */ />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[78%] bg-linear-to-t from-paper/95 from-35% via-paper/70 to-transparent md:hidden" /* taste-skill-ignore: velo neutro bajo texto sobre foto */ />

          <div className="page-gutter absolute inset-x-0 bottom-0 pb-[calc(var(--mobile-bar)+env(safe-area-inset-bottom)+var(--announce-h)+1.5rem)] md:inset-y-0 md:flex md:items-center md:pt-(--header-h) md:pb-(--announce-h)">
            <div className="page-container grid">
              {chapters.map((chapter, i) => (
                <Chapter key={i} chapter={chapter} index={i} serviceSlug={content.nextSlotService} settings={settings} />
              ))}
            </div>
          </div>

          <a
            href="#tras-portada"
            className="absolute right-(--gutter) bottom-[calc(var(--announce-h)+1.5rem)] hidden min-h-11 items-center gap-1.5 text-small font-medium text-ink underline-offset-4 hover:underline md:inline-flex"
          >
            {content.skipLabel} <ArrowDown aria-hidden className="size-4" />
          </a>
        </div>
      </section>
      <div id="tras-portada" tabIndex={-1} className="outline-none" />
    </>
  );
}
