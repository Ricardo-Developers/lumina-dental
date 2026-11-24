import Link from "next/link";
import { Phone } from "lucide-react";
import { HomeLink } from "@/components/site/home-link";
import { BrandMark } from "@/components/site/brand-mark";
import { fill, telHref } from "@/lib/content/format";
import { getCurrentYear, getSiteShell } from "@/lib/content/site";

/**
 * Plantilla de la reserva: solo el logo y el teléfono, sin menú ni pie
 * completo. Menos distracciones mientras se completa la cita.
 */
export default async function BookingLayout({ children }: LayoutProps<"/">) {
  const [{ settings, theme }, year] = await Promise.all([getSiteShell(), getCurrentYear()]);
  return (
    <>
      <a
        href="#contenido"
        className="sr-only z-60 rounded-full bg-gold px-5 py-3 font-medium text-gold-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {settings.labels.skipToContent}
      </a>
      <header className="page-gutter">
        <div className="page-container flex h-(--header-h) items-center justify-between gap-6">
          <HomeLink className="flex items-center gap-3">
            <BrandMark logoPath={theme.logoPath} className="size-9 lg:size-10" />
            <span className="font-display text-[1.5rem] leading-none tracking-[-0.01em] lg:text-[1.625rem]">{settings.name}</span>
          </HomeLink>
          <a href={telHref(settings.contact.phone)} className="tabular inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline">
            <Phone aria-hidden className="size-4" />
            <span className="hidden sm:inline">{settings.contact.phoneDisplay}</span>
            <span className="sm:hidden">{settings.labels.call}</span>
          </a>
        </div>
      </header>
      <main id="contenido" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <footer className="page-gutter pb-40 md:pb-10">
        <div className="page-container flex flex-wrap items-center justify-between gap-4 text-small text-ink-soft">
          <p>{fill(settings.footer.imprint, { year })}</p>
          <ul className="flex flex-wrap gap-x-6">
            {settings.footer.legalLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-ink hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </>
  );
}
