import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SitePages } from "@/lib/content/page-types";

/** Contenido de la página 404 (con o sin cabecera alrededor). */
export function NotFoundView({ content }: { content: SitePages["errores"]["notFound"] }) {
  return (
    <section className="page-gutter py-(--section)">
      <div className="page-container max-w-[52rem]">
        <p aria-hidden className="font-display text-[clamp(5rem,3rem+8vw,10rem)] leading-none text-brand/25">
          404
        </p>
        <h1 className="mt-4 text-[clamp(2.25rem,1.5rem+2.6vw,3.75rem)] leading-[1.05]">{content.title}</h1>
        <p className="mt-5 max-w-[46ch] text-ink-soft md:text-[1.125rem]">{content.text}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button asChild size="lg" className="gap-3 pr-2 pl-7">
            <Link href="/">
              {content.homeLabel}
              <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white/15">
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          </Button>
          <Link
            href="/servicios"
            className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
          >
            {content.servicesLabel} <ArrowUpRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
