"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { seedSitePages } from "@/seed/site-pages";

/**
 * Error inesperado en una página. Funciona en el navegador sin consultar la
 * base (podría ser justo lo que falló), así que usa los textos de la semilla.
 */
export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  const content = seedSitePages.errores.error;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="page-gutter py-(--section)">
      <div className="page-container max-w-[52rem]" role="alert">
        <h1 className="text-[clamp(2.25rem,1.5rem+2.6vw,3.75rem)] leading-[1.05]">{content.title}</h1>
        <p className="mt-5 max-w-[46ch] text-ink-soft md:text-[1.125rem]">{content.text}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button size="lg" className="px-8" onClick={() => retry()}>
            {content.retryLabel}
          </Button>
          <Link href="/" className="inline-flex min-h-11 items-center font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2">
            {content.homeLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
