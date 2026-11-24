import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SiteSettings } from "@/lib/content/types";

/** Franja de ayuda: para quien no sabe qué tratamiento necesita. */
export function HelpBand({ help }: { help: SiteSettings["servicesHelp"] }) {
  return (
    <section aria-labelledby="ayuda-tratamiento" className="page-gutter pb-(--section)">
      <div data-reveal className="page-container grid gap-6 rounded-[2rem] bg-(--tint-3) p-8 md:grid-cols-12 md:items-center md:p-14">
        <div className="md:col-span-7">
          <h2 id="ayuda-tratamiento" className="max-w-[22ch] text-[clamp(1.75rem,1.2rem+2vw,2.75rem)] leading-[1.08]">
            {help.title}
          </h2>
          <p className="mt-4 max-w-[48ch] text-ink-soft md:text-[1.125rem]">{help.text}</p>
        </div>
        <div className="md:col-span-4 md:col-start-9 md:justify-self-end">
          <Button asChild size="lg" className="gap-3 pr-2 pl-7">
            <Link href={help.link.href}>
              {help.link.label}
              <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white/15">
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
