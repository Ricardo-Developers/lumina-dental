"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { telHref } from "@/lib/content/format";
import type { NavLink as NavLinkType, ServiceCategory, ServiceSummary, UiLabels } from "@/lib/content/types";
import { NavLink } from "./nav-link";

type Props = {
  siteName: string;
  tagline: string;
  nav: NavLinkType[];
  categories: ServiceCategory[];
  services: ServiceSummary[];
  phone: string;
  phoneDisplay: string;
  labels: Pick<UiLabels, "menu" | "closeMenu" | "services" | "allServices" | "book" | "call" | "primaryNavLabel">;
};

/** Menú de teléfono y tablet: panel lateral con navegación, servicios y contacto. */
export function MobileMenu({ siteName, tagline, nav, categories, services, phone, phoneDisplay, labels }: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const servicesHref = nav.find((n) => n.menu === "services")?.href ?? "/servicios";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={labels.menu} className="-mr-2">
          <Menu aria-hidden className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" closeLabel={labels.closeMenu} className="w-full max-w-md overflow-y-auto px-6 pt-5 pb-10 sm:max-w-md">
        <SheetTitle className="font-display text-2xl font-normal tracking-[-0.02em]">{siteName}</SheetTitle>
        <SheetDescription className="text-small text-ink-soft">{tagline}</SheetDescription>

        <nav aria-label={labels.primaryNavLabel} className="mt-6">
          <ul className="space-y-1 font-display text-[1.75rem] leading-tight tracking-[-0.02em]">
            {nav.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href} onNavigate={close}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-10 space-y-6">
          {categories.map((c) => {
            const items = services.filter((s) => s.categorySlug === c.slug);
            if (items.length === 0) return null;
            return (
              <div key={c.slug}>
                <p className="text-small text-ink-soft">{c.name}</p>
                <ul className="mt-1">
                  {items.map((s) => (
                    <li key={s.slug}>
                      <NavLink href={`/servicios/${s.slug}`} onNavigate={close}>
                        {s.name}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          <NavLink href={servicesHref} onNavigate={close} className="font-medium">
            {labels.allServices}
          </NavLink>
        </div>

        <div className="mt-10 flex flex-col gap-3">
          <Button asChild size="lg">
            <Link href="/reservar" onClick={close}>
              {labels.book}
            </Link>
          </Button>
          <Button asChild variant="ghost" size="lg">
            <a href={telHref(phone)}>
              <Phone aria-hidden /> {labels.call} {phoneDisplay}
            </a>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
