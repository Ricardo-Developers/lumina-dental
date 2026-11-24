import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingWizard } from "@/components/booking/booking-wizard";
import { getBookingCatalog } from "@/lib/booking/catalog";
import { getHomeContent } from "@/lib/content/home";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [page, { settings }] = await Promise.all([getSitePage("reservar"), getSiteShell()]);
  return pageMetadata(settings, { title: page.seo.title, description: page.seo.description, path: "/reservar" });
}

/** Esqueleto mientras el asistente lee la dirección (servicio, sede, hora elegidos). */
function WizardSkeleton() {
  return (
    <div className="page-gutter pb-(--section)" aria-busy="true">
      <div className="page-container grid gap-10 motion-safe:animate-pulse lg:grid-cols-12 lg:gap-8">
        <div className="space-y-4 lg:col-span-7">
          <div className="h-4 w-40 rounded-full bg-paper-2" />
          <div className="h-1.5 rounded-full bg-paper-2" />
          <div className="mt-8 h-10 w-2/3 rounded-[1rem] bg-paper-2" />
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-36 rounded-[1.25rem] bg-paper-2" />
            ))}
          </div>
        </div>
        <div className="h-64 rounded-[1.5rem] bg-paper-2 lg:col-span-4 lg:col-start-9" />
      </div>
    </div>
  );
}

/** Reservar: cabecera corta y el asistente de 5 pasos. */
export default async function BookPage() {
  const [page, shell, catalog, home] = await Promise.all([getSitePage("reservar"), getSiteShell(), getBookingCatalog(), getHomeContent()]);
  const { settings, categories, locations } = shell;

  return (
    <>
      <header className="page-gutter pt-6 pb-8 md:pt-10 md:pb-12">
        <div className="page-container">
          <h1 className="text-[clamp(2.25rem,1.4rem+3vw,4rem)] leading-[1.04] tracking-[-0.015em]">{page.title}</h1>
          <p className="mt-3 max-w-[48ch] text-ink-soft md:text-[1.125rem]">{page.lead}</p>
        </div>
      </header>
      <Suspense fallback={<WizardSkeleton />}>
        <BookingWizard
          data={{
            content: page,
            settings: {
              labels: settings.labels,
              contact: settings.contact,
              locale: settings.locale,
              currency: settings.currency,
              timezone: settings.timezone,
            },
            categories,
            services: catalog.services,
            locations: locations.map((l) => ({
              slug: l.slug,
              name: l.name,
              address: l.address,
              reference: l.reference,
              district: l.district,
              imagePath: l.imagePath,
              hours: l.hours,
              closures: l.closures,
            })),
            dentists: catalog.dentists,
            units: { durationUnit: home.services.durationUnit, hoursUnit: home.services.hoursUnit, fromLabel: home.services.fromLabel },
            maxAdvanceDays: catalog.rules.maxAdvanceDays,
          }}
        />
      </Suspense>
    </>
  );
}
