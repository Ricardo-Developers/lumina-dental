import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { AppointmentActions } from "@/components/booking/appointment-actions";
import { Button } from "@/components/ui/button";
import { getAppointment } from "@/lib/booking/appointment";
import { getBookingCatalog } from "@/lib/booking/catalog";
import { directionsHref, fill, whatsappHref } from "@/lib/content/format";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getSitePage("cita");
  return { title: page.seo.title, description: page.seo.description, robots: { index: false, follow: false } };
}

const gDate = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Página privada de la cita: se abre con el código y el enlace que recibe el paciente. */
export default function AppointmentPage({ params, searchParams }: PageProps<"/reservar/cita/[code]">) {
  return (
    <Suspense
      fallback={
        <div className="page-gutter py-12" aria-busy="true">
          <div className="page-container max-w-[52rem] space-y-4 motion-safe:animate-pulse">
            <div className="h-12 w-3/4 rounded-[1rem] bg-paper-2" />
            <div className="h-64 rounded-[1.5rem] bg-paper-2" />
          </div>
        </div>
      }
    >
      <AppointmentView params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function AppointmentView({ params, searchParams }: PageProps<"/reservar/cita/[code]">) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  const token = typeof sp.t === "string" ? sp.t : null;
  const justBooked = sp.nueva === "1";
  const [appt, page, booking, { settings, locations }, catalog] = await Promise.all([
    getAppointment(code, token),
    getSitePage("cita"),
    getSitePage("reservar"),
    getSiteShell(),
    getBookingCatalog(),
  ]);

  if (!appt || !token) {
    return (
      <section className="page-gutter py-12 md:py-20">
        <div className="page-container max-w-[52rem]">
          <h1 className="text-[clamp(2.25rem,1.5rem+2.6vw,3.5rem)] leading-[1.05]">{page.notFound.title}</h1>
          <p className="mt-4 max-w-[48ch] text-ink-soft md:text-[1.125rem]">{page.notFound.text}</p>
          <a href={whatsappHref(settings.contact.whatsapp, settings.contact.whatsappMessage)} className="mt-6 inline-flex min-h-11 items-center gap-1.5 font-medium text-brand underline underline-offset-[6px]">
            {settings.labels.whatsapp} <ArrowUpRight aria-hidden className="size-4" />
          </a>
        </div>
      </section>
    );
  }

  const tz = settings.timezone;
  const day = new Intl.DateTimeFormat(settings.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: tz }).format(new Date(appt.startsAt));
  const time = (iso: string) => new Intl.DateTimeFormat(settings.locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(new Date(iso));
  const when = `${day}, ${time(appt.startsAt)} ${settings.labels.rangeSeparator} ${time(appt.endsAt)}`;
  const active = appt.status === "pending" || appt.status === "confirmed";
  const statusTone = active ? "bg-(--tint-1) text-brand" : appt.status === "cancelled" ? "bg-[color-mix(in_oklab,var(--danger),var(--paper)_88%)] text-danger" : "bg-paper-3 text-ink";

  const title = fill(page.calendarTitle, { service: appt.serviceName, clinic: settings.name });
  const place = `${settings.name} ${appt.locationName}, ${appt.locationAddress}`;
  // Google Calendar recibe el código, nunca el enlace privado
  const googleUrl = `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${gDate(appt.startsAt)}/${gDate(appt.endsAt)}`,
    details: `${page.codeLabel}: ${appt.code}`,
    location: place,
    ctz: tz,
  })}`;
  const location = locations.find((l) => l.slug === appt?.locationSlug);
  const shareText = fill(page.shareText, { clinic: settings.name, service: appt.serviceName, when, location: appt.locationName, code: appt.code });

  return (
    <section className="page-gutter pt-6 pb-(--section) md:pt-10">
      <div className="page-container max-w-[56rem]">
        <h1 className="text-[clamp(2.25rem,1.4rem+3vw,4rem)] leading-[1.04] tracking-[-0.015em]">
          {justBooked && active ? fill(page.bookedTitle, { name: appt.patientFirstName }) : page.title}
        </h1>
        {justBooked && active ? <p className="mt-4 max-w-[50ch] text-ink-soft md:text-[1.125rem]">{page.bookedText}</p> : null}

        <div className="mt-10 rounded-[2rem] bg-paper-2 p-6 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-small text-ink-soft">{page.codeLabel}</p>
              <p className="tabular mt-1 font-display text-[clamp(2rem,1.6rem+1.6vw,2.75rem)] leading-none tracking-[0.04em]">{appt.code}</p>
            </div>
            <span className={`inline-flex min-h-9 items-center rounded-full px-4 text-small font-medium ${statusTone}`}>{page.status[appt.status]}</span>
          </div>

          <dl className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-small text-ink-soft">{page.whenLabel}</dt>
              <dd className="mt-1 font-display text-[1.5rem] leading-snug first-letter:uppercase">{when}</dd>
            </div>
            <div>
              <dt className="text-small text-ink-soft">{page.serviceLabel}</dt>
              <dd className="mt-1 font-medium">
                <Link href={`/servicios/${appt.serviceSlug}`} className="underline-offset-4 hover:underline">
                  {appt.serviceName}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-small text-ink-soft">{page.dentistLabel}</dt>
              <dd className="mt-1 font-medium">
                <Link href={`/equipo/${appt.dentistSlug}`} className="underline-offset-4 hover:underline">
                  {appt.dentistName}
                </Link>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-small text-ink-soft">{page.locationLabel}</dt>
              <dd className="mt-1 flex gap-2">
                <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-soft" />
                <span>
                  <span className="font-medium">{appt.locationName}</span> · {appt.locationAddress}
                  {location?.reference ? <span className="block text-ink-soft">{location.reference}</span> : null}
                  <a
                    href={directionsHref(appt.lat, appt.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex min-h-11 items-center gap-1 font-medium text-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
                  >
                    {settings.labels.directions} <ArrowUpRight aria-hidden className="size-4" />
                  </a>
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-8">
          <AppointmentActions
            code={appt.code}
            token={token}
            canChange={appt.canChange}
            active={active}
            serviceSlug={appt.serviceSlug}
            locationSlug={appt.locationSlug}
            dentistSlug={appt.dentistSlug}
            content={page}
            booking={booking}
            locale={settings.locale}
            timezone={tz}
            maxAdvanceDays={catalog.rules.maxAdvanceDays}
            cancelWindowHours={catalog.rules.cancelWindowHours}
            googleUrl={googleUrl}
            icsUrl={`/reservar/cita/${appt.code}/calendario?t=${encodeURIComponent(token)}`}
            shareText={shareText}
            phone={appt.locationPhone || settings.contact.phone}
            phoneDisplay={location?.phoneDisplay ?? settings.contact.phoneDisplay}
            whatsapp={settings.contact.whatsapp}
            whatsappMessage={settings.contact.whatsappMessage}
            whatsappLabel={settings.labels.whatsapp}
          />
        </div>

        {!active ? (
          <Button asChild size="lg" className="mt-10 gap-3 pr-2 pl-7">
            <Link href={`/reservar?servicio=${appt.serviceSlug}&sede=${appt.locationSlug}`}>
              {settings.labels.book}
              <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white/15">
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          </Button>
        ) : null}
      </div>
    </section>
  );
}
