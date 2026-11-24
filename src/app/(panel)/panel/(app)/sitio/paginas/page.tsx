import type { Metadata } from "next";
import Link from "next/link";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { fill } from "@/lib/content/format";
import { getSiteShell } from "@/lib/content/site";
import { PAGE_NAMES } from "@/lib/panel/field-labels";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.site.pages.title };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function PagesAdmin() {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return <p>{P.common.forbidden}</p>;
  const [db, { settings }] = await Promise.all([createSessionClient(), getSiteShell()]);
  const { data } = await db.from("pages").select("slug, updated_at");
  const updated = new Map((data ?? []).map((p) => [p.slug as string, p.updated_at as string]));
  const date = (iso: string) => new Intl.DateTimeFormat(settings.locale, { dateStyle: "medium", timeZone: settings.timezone }).format(new Date(iso));
  return (
    <div className="space-y-6">
      <PanelHeader title={P.site.pages.title} lead={P.site.pages.lead} />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Object.entries(PAGE_NAMES).map(([slug, name]) => (
          <li key={slug}>
            <Link href={`/panel/sitio/paginas/${slug}`} className="block rounded-[1.25rem] bg-paper-2 p-5 hover:bg-paper-3">
              <span className="block font-display text-[1.375rem] leading-tight">{name}</span>
              {updated.get(slug) ? <span className="mt-1 block text-small text-ink-soft">{fill(P.site.pages.updated, { date: date(updated.get(slug)!) })}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
