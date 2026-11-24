import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ManualAppointmentForm } from "@/components/panel/citas/manual-form";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getSitePage } from "@/lib/content/pages";
import { getSiteShell } from "@/lib/content/site";
import { getApptOptions } from "@/lib/panel/appointments";
import { P } from "@/lib/panel/strings";
import { siteUrl } from "@/lib/seo";
import { toLocal } from "@/lib/time/opening";

export const metadata: Metadata = { title: P.appts.form.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function NewAppointmentPage() {
  const staff = await requireStaff();
  if (!CAN.manageAppointments(staff.role)) return <p>{P.common.forbidden}</p>;
  const [{ settings }, options, booking] = await Promise.all([getSiteShell(), getApptOptions(), getSitePage("reservar")]);
  return (
    <div className="space-y-6">
      <Link href="/panel/citas" className="inline-flex min-h-11 items-center gap-2 text-small font-medium text-ink-soft hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        {P.appts.detail.back}
      </Link>
      <PanelHeader title={P.appts.form.title} lead={P.appts.form.lead} />
      <ManualAppointmentForm
        services={options.services.map((s) => ({ id: s.id, slug: s.slug, name: s.name }))}
        locations={options.locations.map((l) => ({ id: l.id, slug: l.slug, name: l.name }))}
        dentists={options.dentists}
        today={toLocal(new Date(), settings.timezone).date}
        timezone={settings.timezone}
        clinic={settings.name}
        siteUrl={siteUrl()}
        bookingErrors={booking.errors}
      />
    </div>
  );
}
