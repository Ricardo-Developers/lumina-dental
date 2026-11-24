import type { Metadata } from "next";
import Link from "next/link";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getSiteShell } from "@/lib/content/site";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.activity.title };

const PAGE = 50;

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function ActivityPage({ searchParams }: PageProps<"/panel/configuracion/actividad">) {
  const staff = await requireStaff();
  if (!CAN.viewActivity(staff.role)) return <p>{P.common.forbidden}</p>;
  const [sp, db, { settings }] = await Promise.all([searchParams, createSessionClient(), getSiteShell()]);
  const page = Math.max(1, Math.min(100, Number(sp.pagina) || 1));
  const { data } = await db.from("activity_log").select("id, action, entity, entity_id, details, created_at").order("created_at", { ascending: false }).range(0, page * PAGE);
  const rows = data ?? [];
  const when = (iso: string) => new Intl.DateTimeFormat(settings.locale, { dateStyle: "medium", timeStyle: "short", hourCycle: "h23", timeZone: settings.timezone }).format(new Date(iso));
  const describe = (action: string, entity: string, details: Record<string, unknown>) => {
    const verb = (P.activity.verbs as Record<string, string>)[action.split(".")[1] ?? ""] ?? action;
    const what = (P.activity.entities as Record<string, string>)[entity] ?? entity;
    const extra = [details.code, details.name, details.title, details.email].find((x) => typeof x === "string") as string | undefined;
    return `${verb} ${what}${extra ? ` (${extra})` : ""}`;
  };

  return (
    <div className="space-y-6">
      <PanelHeader title={P.activity.title} lead={P.activity.lead} />
      {rows.length === 0 ? (
        <p className="rounded-[1.25rem] bg-paper-2 p-6 text-ink-soft">{P.activity.empty}</p>
      ) : (
        <ol className="space-y-1.5">
          {rows.slice(0, page * PAGE).map((r) => {
            const details = (r.details ?? {}) as Record<string, unknown>;
            const link = r.entity === "appointment" && r.entity_id ? `/panel/citas/${r.entity_id}` : null;
            return (
              <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-[1rem] bg-paper-2 px-4 py-3">
                <p>
                  <span className="font-medium">{typeof details.by === "string" ? details.by : "?"}</span> {link ? <Link href={link} className="underline-offset-4 hover:underline">{describe(r.action, r.entity, details)}</Link> : describe(r.action, r.entity, details)}
                </p>
                <time dateTime={r.created_at} className="text-small text-ink-soft">
                  {when(r.created_at)}
                </time>
              </li>
            );
          })}
        </ol>
      )}
      {rows.length > page * PAGE ? (
        <Link href={`/panel/configuracion/actividad?pagina=${page + 1}`} className="inline-flex min-h-11 items-center rounded-full bg-paper-2 px-5 font-medium hover:bg-paper-3">
          {P.activity.more}
        </Link>
      ) : null}
    </div>
  );
}
