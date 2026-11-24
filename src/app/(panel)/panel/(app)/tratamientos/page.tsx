import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { formatDuration, formatPrice } from "@/lib/content/format";
import { getHomeContent } from "@/lib/content/home";
import { getSiteShell } from "@/lib/content/site";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.clinic.services.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function ServicesAdminPage() {
  const staff = await requireStaff();
  if (!CAN.manageClinic(staff.role)) return <p>{P.common.forbidden}</p>;
  const [db, { settings }, home] = await Promise.all([createSessionClient(), getSiteShell(), getHomeContent()]);
  const [cats, services] = await Promise.all([
    db.from("service_categories").select("id, name").order("sort_order"),
    db.from("services").select("id, name, category_id, duration_minutes, price_from, active, bookable").order("sort_order"),
  ]);
  return (
    <div className="space-y-6">
      <PanelHeader
        title={P.clinic.services.title}
        lead={P.clinic.services.lead}
        actions={
          <Button asChild className="gap-2 px-5">
            <Link href="/panel/tratamientos/nuevo">
              <Plus aria-hidden className="size-4" />
              {P.clinic.services.new}
            </Link>
          </Button>
        }
      />
      {(cats.data ?? []).map((c) => {
        const items = (services.data ?? []).filter((s) => s.category_id === c.id);
        if (items.length === 0) return null;
        return (
          <section key={c.id}>
            <h2 className="mb-2 text-[1.25rem]">{c.name}</h2>
            <ul className="space-y-1.5">
              {items.map((s) => (
                <li key={s.id}>
                  <Link href={`/panel/tratamientos/${s.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-[1rem] bg-paper-2 px-4 py-3 hover:bg-paper-3">
                    <span className="font-medium">{s.name}</span>
                    <span className="tabular flex gap-4 text-small text-ink-soft">
                      <span>{formatDuration(s.duration_minutes, home.services)}</span>
                      <span>{s.price_from === null ? "" : formatPrice(Number(s.price_from), settings)}</span>
                      <span>{s.active ? P.common.active : P.common.inactive}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
