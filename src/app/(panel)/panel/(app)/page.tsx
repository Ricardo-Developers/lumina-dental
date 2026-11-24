import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Check, Circle } from "lucide-react";
import { Panel, PanelHeader, StatusPill } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { fill } from "@/lib/content/format";
import { getSiteShell } from "@/lib/content/site";
import { getDashboard } from "@/lib/panel/dashboard";
import { READY } from "@/lib/panel/nav";
import { P } from "@/lib/panel/strings";

export const metadata: Metadata = { title: P.nav.home };

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

/** Inicio del panel: cifras de la semana, agenda de hoy, avisos y puesta en marcha. */
export default async function PanelHome() {
  const staff = await requireStaff();
  const { settings } = await getSiteShell();
  const tz = settings.timezone;
  const d = await getDashboard(staff, tz, CAN.manageSite(staff.role));

  const time = (iso: string) => new Intl.DateTimeFormat(settings.locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(new Date(iso));
  const longToday = new Intl.DateTimeFormat(settings.locale, { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(new Date());
  const dayShort = (date: string) => new Intl.DateTimeFormat(settings.locale, { weekday: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)).replace(".", "");
  const max = Math.max(1, ...d.perDay.map((x) => x.count));

  const stats = [
    { label: P.home.stats.today, value: String(d.todayCount) },
    { label: P.home.stats.week, value: String(d.weekCount) },
    { label: P.home.stats.cancelled, value: String(d.cancelledLastWeek) },
    { label: P.home.stats.occupancy, value: d.occupancy === null ? P.home.stats.noSchedule : `${d.occupancy} %`, hint: P.home.stats.occupancyHint },
  ];

  const alerts = [
    ...(d.newMessages > 0 ? [{ text: fill(P.home.newMessages, { n: d.newMessages }), href: "/panel/mensajes" }] : []),
    ...(d.pending > 0 ? [{ text: fill(P.home.pending, { n: d.pending }), href: "/panel/citas" }] : []),
  ];

  const launchItems = d.launch
    ? [
        { done: d.launch.email, text: P.home.launch.email, href: "/panel/sitio/general" },
        { done: d.launch.testimonials, text: P.home.launch.testimonials, href: "/panel/sitio/testimonios" },
        { done: d.launch.reception, text: P.home.launch.reception, href: "/panel/configuracion/usuarios" },
        { done: d.launch.siteUrl, text: P.home.launch.siteUrl, href: null },
      ]
    : [];

  return (
    <div className="space-y-8">
      <PanelHeader title={fill(P.home.greeting, { name: staff.fullName.split(" ")[0] ?? "" })} lead={fill(P.home.lead, { date: longToday })} />

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[1.25rem] bg-paper-2 p-5">
            <dt className="text-small text-ink-soft">{s.label}</dt>
            <dd className="tabular mt-2 font-display text-[2.5rem] leading-none">{s.value}</dd>
            {s.hint ? <p className="mt-2 text-[0.8125rem] text-ink-soft">{s.hint}</p> : null}
          </div>
        ))}
      </dl>

      <div className="grid gap-6 xl:grid-cols-12 xl:items-start">
        <Panel
          title={P.home.todayTitle}
          className="xl:col-span-7"
          action={
            READY.has("/panel/citas") ? (
              <Link href="/panel/citas" className="inline-flex min-h-11 items-center gap-1 text-small font-medium text-brand underline-offset-4 hover:underline">
                {P.home.seeAll} <ArrowUpRight aria-hidden className="size-4" />
              </Link>
            ) : null
          }
        >
          {d.agenda.length === 0 ? (
            <p className="text-ink-soft">{P.home.todayEmpty}</p>
          ) : (
            <ul className="space-y-2">
              {d.agenda.map((a) => (
                <li key={a.id} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 rounded-[0.875rem] bg-paper px-4 py-3">
                  <span className="tabular font-display text-[1.25rem] leading-none">{time(a.startsAt)}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{a.patient}</span>
                    <span className="block truncate text-small text-ink-soft">
                      {a.service} · {a.dentist} · {a.location}
                    </span>
                  </span>
                  <StatusPill status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6 xl:col-span-5">
          <Panel title={P.home.chartTitle}>
            <div className="flex h-40 items-end gap-2" aria-hidden>
              {d.perDay.map((x) => (
                <div key={x.date} className="flex flex-1 flex-col items-center gap-2">
                  <span className="tabular text-small">{x.count}</span>
                  <span className="w-full rounded-t-[0.375rem] bg-brand" style={{ height: `${Math.max(4, (x.count / max) * 100)}px` }} />
                  <span className="text-[0.75rem] text-ink-soft capitalize">{dayShort(x.date)}</span>
                </div>
              ))}
            </div>
            <table className="sr-only">
              <caption>{P.home.chartTitle}</caption>
              <tbody>
                {d.perDay.map((x) => (
                  <tr key={x.date}>
                    <th scope="row">{dayShort(x.date)}</th>
                    <td>{x.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title={P.home.alerts}>
            {alerts.length === 0 ? (
              <p className="text-ink-soft">{P.home.noAlerts}</p>
            ) : (
              <ul className="space-y-2">
                {alerts.map((a) => (
                  <li key={a.text}>
                    {READY.has(a.href) ? (
                      <Link href={a.href} className="flex min-h-11 items-center justify-between rounded-[0.875rem] bg-paper px-4 font-medium hover:bg-paper-3">
                        {a.text} <ArrowUpRight aria-hidden className="size-4" />
                      </Link>
                    ) : (
                      <p className="flex min-h-11 items-center rounded-[0.875rem] bg-paper px-4 font-medium">{a.text}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {launchItems.length > 0 ? (
            <Panel title={P.home.launchTitle}>
              <p className="-mt-2 mb-4 text-small text-ink-soft">{P.home.launchLead}</p>
              <ul className="space-y-2">
                {launchItems.map((item) => {
                  const inner = (
                    <>
                      <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-full ${item.done ? "bg-brand text-brand-ink" : "bg-paper-3 text-ink-soft"}`}>
                        {item.done ? <Check className="size-3.5" strokeWidth={3} /> : <Circle className="size-2.5" />}
                      </span>
                      <span className={item.done ? "text-ink-soft line-through" : ""}>{item.text}</span>
                      {item.done ? <span className="sr-only">{P.home.launchDone}</span> : null}
                    </>
                  );
                  return (
                    <li key={item.text}>
                      {item.href && !item.done && READY.has(item.href) ? (
                        <Link href={item.href} className="flex min-h-11 items-center gap-3 rounded-[0.875rem] px-2 hover:bg-paper-3">
                          {inner}
                        </Link>
                      ) : (
                        <p className="flex min-h-11 items-center gap-3 px-2">{inner}</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
