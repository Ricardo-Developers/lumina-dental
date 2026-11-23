"use client";

import Link from "next/link";
import { NavigationMenu as Nav } from "radix-ui";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { ServiceCategory, ServiceSummary } from "@/lib/content/types";

type Props = {
  label: string;
  allLabel: string;
  allHref: string;
  categories: ServiceCategory[];
  services: ServiceSummary[];
};

/**
 * Menú desplegable de servicios (escritorio). Radix aporta el teclado:
 * Tab/Enter/Escape y flechas. El panel ocupa todo el ancho bajo la cabecera
 * y se separa del fondo por un paso de tono, sin bordes.
 */
export function ServicesMenu({ label, allLabel, allHref, categories, services }: Props) {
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
        <ul
          className="grid gap-x-6"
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
        <div className="mt-6">
          <Nav.Link asChild>
            <Link
              href={allHref}
              className="inline-flex min-h-11 items-center gap-2 font-medium underline-offset-[6px] decoration-2 hover:underline"
            >
              {allLabel} <ArrowRight aria-hidden className="size-4" />
            </Link>
          </Nav.Link>
        </div>
      </Nav.Content>
    </Nav.Item>
  );
}
