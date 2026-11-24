import type { Metadata } from "next";
import Link from "next/link";
import { MessageActions } from "@/components/panel/config-ui";
import { PanelHeader } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { getSiteShell } from "@/lib/content/site";
import { P } from "@/lib/panel/strings";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: P.messages.title };

type Status = "new" | "read" | "archived";

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

/** Bandeja de mensajes del formulario de contacto. */
export default async function MessagesPage({ searchParams }: PageProps<"/panel/mensajes">) {
  const staff = await requireStaff();
  if (!CAN.readMessages(staff.role)) return <p>{P.common.forbidden}</p>;
  const [sp, db, { settings }] = await Promise.all([searchParams, createSessionClient(), getSiteShell()]);
  const status: Status = sp.estado === "read" || sp.estado === "archived" ? sp.estado : "new";
  const { data } = await db.from("messages").select("id, name, email, phone, subject, body, status, created_at").eq("status", status).order("created_at", { ascending: false }).limit(100);
  const when = (iso: string) => new Intl.DateTimeFormat(settings.locale, { dateStyle: "medium", timeStyle: "short", hourCycle: "h23", timeZone: settings.timezone }).format(new Date(iso));

  return (
    <div className="space-y-6">
      <PanelHeader title={P.messages.title} lead={P.messages.lead} />
      <nav aria-label={P.messages.title} className="inline-flex rounded-full bg-paper-2 p-1">
        {(["new", "read", "archived"] as Status[]).map((s) => (
          <Link
            key={s}
            href={s === "new" ? "/panel/mensajes" : `/panel/mensajes?estado=${s}`}
            aria-current={status === s ? "page" : undefined}
            className={`inline-flex min-h-9 items-center rounded-full px-4 text-small font-medium ${status === s ? "bg-paper text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-ink-soft hover:text-ink"}`}
          >
            {P.messages.tabs[s]}
          </Link>
        ))}
      </nav>
      {(data ?? []).length === 0 ? (
        <p className="rounded-[1.25rem] bg-paper-2 p-6 text-ink-soft">{P.messages.empty}</p>
      ) : (
        <ul className="space-y-3">
          {(data ?? []).map((m) => (
            <li key={m.id} className={`rounded-[1.25rem] p-5 ${m.status === "new" ? "bg-paper-2 shadow-[inset_3px_0_0_var(--brand)]" : "bg-paper-2"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-[1.25rem] leading-tight">{m.subject || P.messages.subjectFallback}</p>
                <p className="text-small text-ink-soft">{when(m.created_at)}</p>
              </div>
              <p className="mt-1 text-small text-ink-soft">
                {P.messages.from}: <span className="font-medium text-ink">{m.name}</span>
                {m.phone ? <span className="tabular"> · {m.phone}</span> : null}
                {m.email ? <span className="break-all"> · {m.email}</span> : null}
              </p>
              <p className="mt-3 max-w-[70ch] whitespace-pre-line">{m.body}</p>
              <div className="mt-4">
                <MessageActions id={m.id} status={m.status} name={m.name} phone={m.phone} email={m.email} subject={m.subject} clinic={settings.name} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
