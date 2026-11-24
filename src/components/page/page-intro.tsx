import { MediaImage } from "@/components/site/media-image";
import type { Intro } from "@/lib/content/page-types";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";

/**
 * Cabecera de una página interior: ruta, título grande en serifa, entrada a
 * la derecha (en computadora) y, si hay, una foto amplia de esquinas
 * redondeadas. `children` va bajo la entrada (botones, estado, datos).
 */
export function PageIntro({
  intro,
  crumbs,
  crumbLabel,
  children,
}: {
  intro: Intro;
  crumbs: Crumb[];
  crumbLabel: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="page-gutter pt-6 pb-14 md:pt-10 md:pb-20">
      <div className="page-container">
        <Breadcrumbs items={crumbs} label={crumbLabel} />
        <div className="mt-8 grid gap-6 md:mt-12 lg:grid-cols-12 lg:items-end lg:gap-8">
          <h1 data-reveal className="max-w-[20ch] text-[clamp(2.25rem,1.2rem+4.6vw,5.5rem)] leading-[1.02] tracking-[-0.015em] lg:col-span-8">
            {intro.title}
          </h1>
          <div data-reveal className="lg:col-span-4 lg:pb-3">
            <p className="max-w-[44ch] text-ink-soft md:text-[1.125rem]">{intro.lead}</p>
            {children ? <div className="mt-6">{children}</div> : null}
          </div>
        </div>
        {intro.image ? (
          <div data-reveal="image" className="relative mt-12 aspect-[4/3] overflow-hidden rounded-[2rem] md:mt-16 md:aspect-[21/9]">
            <MediaImage image={intro.image} fill preload fetchPriority="high" sizes="(min-width: 1440px) 90rem, 100vw" />
          </div>
        ) : null}
      </div>
    </header>
  );
}
