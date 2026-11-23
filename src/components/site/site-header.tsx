import Link from "next/link";
import { NavigationMenu as Nav } from "radix-ui";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SiteShell } from "@/lib/content/types";
import { HeaderShell } from "./header-shell";
import { MobileMenu } from "./mobile-menu";
import { NavLink } from "./nav-link";
import { ServicesMenu } from "./services-menu";

/** Aviso superior editable (se oculta desde el panel con "enabled"). */
function AnnouncementBar({ shell }: { shell: SiteShell }) {
  const a = shell.settings.announcement;
  if (!a.enabled || !a.text) return null;
  return (
    <div data-field="brand" data-announcement className="bg-brand text-brand-ink">
      <p className="page-gutter flex min-h-10 flex-wrap items-center gap-x-3 py-2 text-small">
        <span>{a.text}</span>
        {a.href && a.linkLabel ? (
          <Link
            href={a.href}
            className="inline-flex min-h-6 items-center gap-1 font-medium underline decoration-gold decoration-2 underline-offset-4"
          >
            {a.linkLabel} <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        ) : null}
      </p>
    </div>
  );
}

/**
 * Cabecera del sitio: nombre, navegación (con menú de servicios) y
 * "Reservar cita" siempre visible. Fija arriba al hacer scroll.
 */
export function SiteHeader({ shell }: { shell: SiteShell }) {
  const { settings, categories, services } = shell;
  const { labels } = settings;
  const servicesItem = settings.nav.find((n) => n.menu === "services");

  return (
    <>
      <a
        href="#contenido"
        className="sr-only z-60 rounded-full bg-gold px-5 py-3 font-medium text-gold-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {labels.skipToContent}
      </a>
      <AnnouncementBar shell={shell} />
      <HeaderShell>
        <Nav.Root aria-label={labels.primaryNavLabel} className="relative">
          <div className="page-gutter flex h-(--header-h) items-center gap-8">
            <Link
              href="/"
              className="mr-auto font-display text-[1.5rem] leading-none tracking-[-0.02em]"
            >
              {settings.name}
            </Link>

            <Nav.List className="hidden items-center gap-7 lg:flex">
              {settings.nav.map((item) =>
                item.menu === "services" ? (
                  <ServicesMenu
                    key={item.href}
                    label={item.label}
                    allLabel={labels.allServices}
                    allHref={item.href}
                    categories={categories}
                    services={services}
                  />
                ) : (
                  <Nav.Item key={item.href}>
                    <NavLink href={item.href}>{item.label}</NavLink>
                  </Nav.Item>
                ),
              )}
            </Nav.List>

            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link href="/reservar">{labels.book}</Link>
            </Button>

            <div className="lg:hidden">
              <MobileMenu
                siteName={settings.name}
                tagline={settings.tagline}
                nav={settings.nav}
                categories={categories}
                services={services}
                phone={settings.contact.phone}
                phoneDisplay={settings.contact.phoneDisplay}
                labels={labels}
              />
            </div>
          </div>

          {/* Panel desplegable a todo el ancho, bajo la barra */}
          {servicesItem ? (
            <div className="absolute inset-x-0 top-full">
              <Nav.Viewport className="h-(--radix-navigation-menu-viewport-height) w-full overflow-hidden bg-paper-2 shadow-[0_24px_48px_-24px_rgb(8_18_13/0.25)] transition-[height] duration-(--dur-in) ease-(--ease-out) data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:fade-in" /* taste-skill-ignore: menú desplegable que flota */ />
            </div>
          ) : null}
        </Nav.Root>
      </HeaderShell>
    </>
  );
}
