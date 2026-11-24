import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BlocksManager } from "@/components/panel/clinic-editors";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getSiteShell } from "@/lib/content/site";
import { toBlockRows } from "@/lib/panel/blocks";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.clinic.locations.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function LocationsAdminPage() {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return <p>{P.common.forbidden}</p>;
  const [db, { settings }] = await Promise.all([createSessionClient(), getSiteShell()]);
  const [locations, holidays] = await Promise.all([
    db.from("locations").select("id, name, address, district, active").order("sort_order"),
    db.from("time_blocks").select("id, starts_at, ends_at, reason, kind").is("dentist_id", null).is("location_id", null).gte("ends_at", new Date().toISOString()),
  ]);
  return (
    <div className="space-y-6">
      <PanelHeader
        title={P.clinic.locations.title}
        lead={P.clinic.locations.lead}
        actions={
          <Button asChild className="gap-2 px-5">
            <Link href="/panel/sedes/nuevo">
              <Plus aria-hidden className="size-4" />
              {P.clinic.locations.new}
            </Link>
          </Button>
        }
      />
      <ul className="grid gap-3 md:grid-cols-2">
        {(locations.data ?? []).map((l) => (
          <li key={l.id}>
            <Link href={`/panel/sedes/${l.id}`} className="block rounded-[1.25rem] bg-paper-2 p-5 hover:bg-paper-3">
              <span className="block font-display text-[1.5rem] leading-tight">{l.name}</span>
              <span className="mt-1 block text-small text-ink-soft">
                {l.address} · {l.district}
              </span>
              <span className="mt-2 block text-[0.8125rem] text-ink-soft">{l.active ? P.common.active : P.common.inactive}</span>
            </Link>
          </li>
        ))}
      </ul>
      <BlocksManager title={P.clinic.fields.holidays} rows={toBlockRows((holidays.data ?? []) as Parameters<typeof toBlockRows>[0], settings.timezone)} kind="holiday" timezone={settings.timezone} locale={settings.locale} />
    </div>
  );
}
