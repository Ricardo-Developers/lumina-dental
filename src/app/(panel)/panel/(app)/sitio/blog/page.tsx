import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getSiteShell } from "@/lib/content/site";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.content.posts.title };

/** Publicado con fecha futura = programado (el panel siempre se arma al momento). */
const isFuture = (iso: string) => new Date(iso).getTime() > Date.now();

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

export default async function BlogAdmin() {
  const staff = await requireStaff();
  if (!CAN.manageSite(staff.role)) return <p>{P.common.forbidden}</p>;
  const [db, { settings }] = await Promise.all([createSessionClient(), getSiteShell()]);
  const { data } = await db.from("posts").select("id, title, status, published_at").order("published_at", { ascending: false, nullsFirst: true });
  const date = (iso: string) => new Intl.DateTimeFormat(settings.locale, { dateStyle: "medium", timeZone: settings.timezone }).format(new Date(iso));
  return (
    <div className="space-y-6">
      <PanelHeader
        title={P.content.posts.title}
        lead={P.content.posts.lead}
        actions={
          <Button asChild className="gap-2 px-5">
            <Link href="/panel/sitio/blog/nuevo">
              <Plus aria-hidden className="size-4" />
              {P.content.posts.new}
            </Link>
          </Button>
        }
      />
      {(data ?? []).length === 0 ? (
        <p className="rounded-[1.25rem] bg-paper-2 p-6 text-ink-soft">{P.content.posts.empty}</p>
      ) : (
        <ul className="space-y-2">
          {(data ?? []).map((p) => {
            const scheduled = p.status === "published" && p.published_at && isFuture(p.published_at);
            const label = p.status === "draft" ? P.content.posts.draft : scheduled ? P.content.posts.scheduled : P.content.posts.published;
            return (
              <li key={p.id}>
                <Link href={`/panel/sitio/blog/${p.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-[1rem] bg-paper-2 px-5 py-4 hover:bg-paper-3">
                  <span className="font-medium">{p.title}</span>
                  <span className="flex items-center gap-3 text-small text-ink-soft">
                    {p.published_at ? <span>{date(p.published_at)}</span> : null}
                    <span className={`rounded-full px-3 py-1 font-medium ${p.status === "draft" ? "bg-paper-3 text-ink" : "bg-(--tint-1) text-brand"}`}>{label}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
