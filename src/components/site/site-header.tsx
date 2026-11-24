import Link from "next/link";
import { NavigationMenu as Nav } from "radix-ui";
import { ArrowRight, ArrowUpRight, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SiteShell } from "@/lib/content/types";
import { telHref } from "@/lib/content/format";
import { HeaderShell } from "./header-shell";
import { HomeLink } from "./home-link";
import { BrandMark } from "./brand-mark";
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
          <div className="page-gutter flex h-(--header-h) items-center gap-6 xl:gap-8">
            <HomeLink className="mr-auto flex min-w-0 items-center gap-3 lg:mr-0 lg:shrink-0">
              <BrandMark logoPath={shell.theme.logoPath} className="size-9 shrink-0 lg:size-10" />
              {/* min-w-0: con letra grande del teléfono el nombre pasa a dos líneas en vez de ensanchar la página */}
              <span className="min-w-0 font-display text-[1.5rem] leading-none tracking-[-0.01em] lg:text-[1.625rem]">{settings.name}</span>
            </HomeLink>

            {/* Enlaces centrados en el espacio libre entre el logo y las acciones */}
            <div className="hidden flex-1 justify-center lg:flex">
            <Nav.List className="flex items-center gap-6 text-[1rem] text-ink-soft xl:gap-8">
              {settings.nav.map((item) =>
                item.menu === "services" ? (
                  <ServicesMenu
                    key={item.href}
                    label={item.label}
                    allLabel={labels.allServices}
                    allHref={item.href}
                    help={shell.settings.servicesHelp}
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
            </div>

            <a
              href={telHref(settings.contact.phone)}
              className="hidden min-h-11 shrink-0 items-center gap-2 whitespace-nowrap underline-offset-4 hover:underline xl:inline-flex"
            >
              <Phone aria-hidden className="size-4" />
              <span className="tabular">{settings.contact.phoneDisplay}</span>
            </a>

            <Button asChild size="sm" className="hidden shrink-0 gap-2.5 pr-1.5 pl-5 sm:inline-flex">
              <Link href="/reservar">
                {labels.book}
                <span aria-hidden className="grid size-8 place-items-center rounded-full bg-white/15">
                  <ArrowUpRight className="size-4" />
                </span>
              </Link>
            </Button>

            <div className="shrink-0 lg:hidden">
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
