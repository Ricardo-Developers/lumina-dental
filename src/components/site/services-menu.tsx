"use client";

import Link from "next/link";
import { NavigationMenu as Nav } from "radix-ui";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { ServiceCategory, ServiceSummary, SiteSettings } from "@/lib/content/types";

type Props = {
  label: string;
  allLabel: string;
  allHref: string;
  categories: ServiceCategory[];
  services: ServiceSummary[];
  help: SiteSettings["servicesHelp"];
};

/**
 * Menú desplegable de servicios (escritorio). Radix aporta el teclado:
 * Tab/Enter/Escape y flechas. El panel ocupa todo el ancho bajo la cabecera
 * y se separa del fondo por un paso de tono, sin bordes.
 */
export function ServicesMenu({ label, allLabel, allHref, categories, services, help }: Props) {
  const groups = categories
    .map((c) => ({ ...c, items: services.filter((s) => s.categorySlug === c.slug) }))
    .filter((g) => g.items.length > 0);

  return (
    <Nav.Item>
      <Nav.Trigger className="group inline-flex min-h-11 items-center gap-1 underline-offset-[6px] decoration-2 transition-colors duration-(--dur-tap) hover:text-ink hover:underline data-[state=open]:text-ink data-[state=open]:underline">
        {label}
        <ChevronDown
          aria-hidden
          className="size-4 transition-transform duration-(--dur-in) ease-(--ease-out) group-data-[state=open]:rotate-180"
        />
      </Nav.Trigger>
      <Nav.Content className="page-gutter py-8 data-[motion^=from-]:animate-in data-[motion^=from-]:fade-in data-[motion^=to-]:animate-out data-[motion^=to-]:fade-out xl:py-10">
        <div className="flex items-start gap-8">
          <ul
            className="grid flex-1 gap-x-6"
            style={{ gridTemplateColumns: `repeat(${Math.max(groups.length, 1)}, minmax(0, 1fr))` }}
          >
            {groups.map((g) => (
              <li key={g.slug}>
                <p className="text-small text-ink-soft">{g.name}</p>
                <ul className="mt-2 space-y-0.5">
                  {g.items.map((s) => (
                    <li key={s.slug}>
                      <Nav.Link asChild>
                        <Link
                          href={`/servicios/${s.slug}`}
                          className="-mx-2 block rounded-md px-2 py-2 transition-colors duration-(--dur-tap) hover:bg-paper-3 focus-visible:bg-paper-3"
                        >
                          <span className="block leading-snug font-medium">{s.name}</span>
                          <span className="mt-0.5 hidden text-small leading-snug text-ink-soft xl:block">{s.summary}</span>
                        </Link>
                      </Nav.Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          {/* Tarjeta de ayuda: evaluación para quien no sabe qué necesita y el enlace a todos los servicios */}
          <div className="w-[17rem] shrink-0 rounded-[1.25rem] bg-(--tint-3) p-6">
            <p className="font-display text-[1.375rem] leading-tight">{help.title}</p>
            <p className="mt-3 text-small leading-relaxed text-ink-soft">{help.text}</p>
            <div className="mt-4 flex flex-col items-start">
              <Nav.Link asChild>
                <Link
                  href={help.link.href}
                  className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
                >
                  {help.link.label} <ArrowUpRight aria-hidden className="size-4" />
                </Link>
              </Nav.Link>
              <Nav.Link asChild>
                <Link href={allHref} className="inline-flex min-h-11 items-center underline-offset-[6px] hover:underline">
                  {allLabel}
                </Link>
              </Nav.Link>
            </div>
          </div>
        </div>
      </Nav.Content>
    </Nav.Item>
  );
}
