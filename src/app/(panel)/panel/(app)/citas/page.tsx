import type { Metadata } from "next";
import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AgendaCalendar, type CalColumn, type CalItem } from "@/components/panel/citas/calendar";
import { PrintButton } from "@/components/panel/citas/print-button";
import { RealtimeRefresh } from "@/components/panel/citas/realtime-refresh";
import { CitasToolbar } from "@/components/panel/citas/toolbar";
import { PanelHeader, StatusPill } from "@/components/panel/ui";
import { CAN, requireStaff } from "@/lib/auth/staff";
import { fill } from "@/lib/content/format";
import { getSiteShell } from "@/lib/content/site";
import { getApptOptions, listAppointments, type ApptFilters, type ApptRow } from "@/lib/panel/appointments";
import { P } from "@/lib/panel/strings";
import { addDays, toLocal, toMinutes } from "@/lib/time/opening";

export const metadata: Metadata = { title: P.appts.title };

type View = "lista" | "dia" | "semana" | "mes";
const VIEWS: View[] = ["lista", "dia", "semana", "mes"];
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
const mondayOf = (date: string) => addDays(date, -((weekday(date) + 6) % 7));
const monthStart = (date: string) => `${date.slice(0, 7)}-01`;
const nextMonth = (date: string) => {
  const [y, m] = date.split("-").map(Number) as [number, number];
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
};
const prevMonth = (date: string) => {
  const [y, m] = date.split("-").map(Number) as [number, number];
  return m === 1 ? `${y - 1}-12-01` : `${y}-${String(m - 1).padStart(2, "0")}-01`;
};

/** Datos privados y siempre frescos: la página espera sus datos (no se valida como instantánea). */
export const instant = false;

/** Citas: lista, día (por especialista), semana y mes. Con filtros, búsqueda, exportar e imprimir. */
export default async function AppointmentsPage({ searchParams }: PageProps<"/panel/citas">) {
  const staff = await requireStaff();
  const [sp, { settings }, options] = await Promise.all([searchParams, getSiteShell(), getApptOptions()]);
  const tz = settings.timezone;
  const locale = settings.locale;
  const today = toLocal(new Date(), tz).date;

  const view: View = VIEWS.includes(sp.vista as View) ? (sp.vista as View) : "dia";
  const date = isDate(sp.fecha) ? sp.fecha : today;
  const q = typeof sp.q === "string" ? sp.q : "";
  const location = typeof sp.sede === "string" && options.locations.some((l) => l.id === sp.sede) ? sp.sede : undefined;
  // Un dentista solo ve sus citas (la base también lo exige)
  const dentist = staff.role === "dentist" ? (staff.dentistId ?? undefined) : typeof sp.especialista === "string" && options.dentists.some((d) => d.id === sp.especialista) ? sp.especialista : undefined;
  const statusParam = typeof sp.estado === "string" ? sp.estado : "";
  const status = (["active", ...Object.keys(P.status)].includes(statusParam) ? statusParam : undefined) as ApptFilters["status"];

  // Rango según la vista (con búsqueda, un año hacia atrás y hacia adelante)
  let from = date;
  let to = date;
  let prev = addDays(date, -1);
  let next = addDays(date, 1);
  if (view === "semana") {
    from = mondayOf(date);
    to = addDays(from, 6);
    prev = addDays(from, -7);
    next = addDays(from, 7);
  } else if (view === "mes") {
    from = monthStart(date);
    to = addDays(nextMonth(date), -1);
    prev = prevMonth(date);
    next = nextMonth(date);
  } else if (view === "lista") {
    to = addDays(date, 13);
    prev = addDays(date, -14);
    next = addDays(date, 14);
  }
  if (q && view === "lista") {
    from = addDays(today, -365);
    to = addDays(today, 365);
  }

  const rows = await listAppointments({ from, to, location, dentist, status, q }, tz);
  const visible = status ? rows : rows.filter((r) => r.status !== "cancelled");

  const fmt = (o: Intl.DateTimeFormatOptions, d: string) => new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
  const label =
    view === "dia"
      ? fmt({ weekday: "long", day: "numeric", month: "long" }, date)
      : view === "semana"
        ? `${fmt({ day: "numeric", month: "short" }, from)} ${settings.labels.rangeSeparator} ${fmt({ day: "numeric", month: "short", year: "numeric" }, to)}`
        : view === "mes"
          ? fmt({ month: "long", year: "numeric" }, from)
          : q
            ? fill(P.appts.count, { n: visible.length })
            : `${fmt({ day: "numeric", month: "short" }, from)} ${settings.labels.rangeSeparator} ${fmt({ day: "numeric", month: "short" }, to)}`;

  const localOf = (iso: string) => toLocal(new Date(iso), tz);
  const time = (iso: string) => {
    const m = localOf(iso).minutes;
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  };

  // Rango de horas de la agenda: horario de las sedes elegidas
  const hoursRows = options.hours.filter((h) => !location || h.location_id === location);
  const startMinute = Math.min(...hoursRows.map((h) => toMinutes(String(h.start_time).slice(0, 5))), 8 * 60);
  const endMinute = Math.max(...hoursRows.map((h) => toMinutes(String(h.end_time).slice(0, 5))), 19 * 60);

  const toItem = (r: ApptRow, column: string, extra: string): CalItem => ({
    id: r.id,
    column,
    start: localOf(r.startsAt).minutes,
    end: localOf(r.endsAt).minutes,
    status: r.status,
    patient: r.patient,
    service: r.service,
    extra,
  });

  let calendar: { columns: CalColumn[]; items: CalItem[] } | null = null;
  if (view === "dia") {
    const wd = weekday(date);
    const working = new Set(options.schedules.filter((s) => s.weekday === wd && (!location || s.location_id === location)).map((s) => s.dentist_id as string));
    const withAppts = new Set(visible.map((r) => r.dentistId));
    const cols = options.dentists
      .filter((d) => (dentist ? d.id === dentist : working.has(d.id) || withAppts.has(d.id)))
      .map((d) => ({ key: d.id, label: d.name, date, dentistId: d.id }));
    calendar = { columns: cols, items: visible.map((r) => toItem(r, r.dentistId, r.location)) };
  } else if (view === "semana") {
    const cols = Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => ({ key: d, label: fmt({ weekday: "short", day: "numeric" }, d).replace(".", ""), date: d }));
    calendar = { columns: cols, items: visible.map((r) => toItem(r, localOf(r.startsAt).date, r.dentist)) };
  }

  const canManage = CAN.manageAppointments(staff.role);
  const exportHref = `/panel/citas/exportar?${new URLSearchParams(Object.entries({ desde: from, hasta: to, sede: location ?? "", especialista: dentist ?? "", estado: statusParam, q }).filter(([, v]) => v))}`;

  return (
    <div className="space-y-6">
      <PanelHeader
        title={P.appts.title}
        lead={P.appts.lead}
        actions={
          <>
            <RealtimeRefresh label={P.appts.live} />
            <PrintButton label={P.appts.print} />
            <Button asChild variant="ghost" className="gap-2 px-4 print:hidden">
              <a href={exportHref}>
                <Download aria-hidden className="size-4" />
                {P.appts.export}
              </a>
            </Button>
            {canManage ? (
              <Button asChild className="gap-2 px-5 print:hidden">
                <Link href="/panel/citas/nueva">
                  <Plus aria-hidden className="size-4" />
                  {P.appts.new}
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <CitasToolbar
        view={view}
        label={label}
        prev={prev}
        next={next}
        today={today}
        locations={options.locations.map((l) => ({ id: l.id, name: l.name }))}
        dentists={options.dentists}
        showDentistFilter={staff.role !== "dentist"}
      />

      {calendar ? (
        calendar.columns.length === 0 ? (
          <p className="rounded-[1.25rem] bg-paper-2 p-6 text-ink-soft">{P.appts.empty}</p>
        ) : (
          <AgendaCalendar columns={calendar.columns} items={calendar.items} startMinute={startMinute} endMinute={endMinute} timezone={tz} canDrag={canManage} />
        )
      ) : view === "mes" ? (
        <MonthGrid from={from} to={to} today={today} rows={visible} locale={locale} localDate={(iso) => localOf(iso).date} />
      ) : visible.length === 0 ? (
        <p className="rounded-[1.25rem] bg-paper-2 p-6 text-ink-soft">{P.appts.empty}</p>
      ) : (
        <ListView rows={visible} time={time} dayLabel={(iso) => fmt({ weekday: "long", day: "numeric", month: "long" }, localOf(iso).date)} dayKey={(iso) => localOf(iso).date} />
      )}
    </div>
  );
}

function ListView({ rows, time, dayLabel, dayKey }: { rows: ApptRow[]; time: (iso: string) => string; dayLabel: (iso: string) => string; dayKey: (iso: string) => string }) {
  const groups = new Map<string, ApptRow[]>();
  for (const r of rows) groups.set(dayKey(r.startsAt), [...(groups.get(dayKey(r.startsAt)) ?? []), r]);
  return (
    <div className="space-y-6">
      {[...groups.values()].map((list) => (
        <section key={dayKey(list[0]!.startsAt)}>
          <h2 className="mb-2 text-[1.25rem] first-letter:uppercase">{dayLabel(list[0]!.startsAt)}</h2>
          <div className="overflow-x-auto rounded-[1.25rem] bg-paper-2">
            <table className="w-full min-w-[44rem] text-left text-small">
              <thead className="text-ink-soft">
                <tr>
                  {(["time", "patient", "service", "dentist", "location", "status"] as const).map((k) => (
                    <th key={k} scope="col" className="px-4 pt-3 pb-2 font-normal">
                      {P.appts.columns[k]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} className="border-t border-paper hover:bg-paper-3">
                    <td className="tabular px-4 py-3 font-medium">
                      <Link href={`/panel/citas/${r.id}`} className="underline-offset-4 hover:underline">
                        {time(r.startsAt)}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/panel/citas/${r.id}`} className="font-medium underline-offset-4 hover:underline">
                        {r.patient}
                      </Link>
                      <span className="tabular block text-ink-soft">{r.phone}</span>
                    </td>
                    <td className="px-4 py-3">{r.service}</td>
                    <td className="px-4 py-3">{r.dentist}</td>
                    <td className="px-4 py-3">{r.location}</td>
                    <td className="px-4 py-3">
                      <StatusPill status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}

function MonthGrid({ from, to, today, rows, locale, localDate }: { from: string; to: string; today: string; rows: ApptRow[]; locale: string; localDate: (iso: string) => string }) {
  const count = new Map<string, number>();
  for (const r of rows) count.set(localDate(r.startsAt), (count.get(localDate(r.startsAt)) ?? 0) + 1);
  const first = mondayOf(from);
  const days: string[] = [];
  for (let d = first; d <= to || weekday(d) !== 1; d = addDays(d, 1)) days.push(d);
  const names = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(new Date(`${addDays(first, i)}T12:00:00Z`)).replace(".", ""));
  return (
    <div className="rounded-[1.25rem] bg-paper-2 p-2 sm:p-3">
      <div className="grid grid-cols-7 gap-1 text-center text-[0.75rem] text-ink-soft">
        {names.map((n) => (
          <span key={n} className="py-2 capitalize">
            {n}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const n = count.get(d) ?? 0;
          const inMonth = d >= from && d <= to;
          return (
            <Link
              key={d}
              href={`/panel/citas?vista=dia&fecha=${d}`}
              className={`flex aspect-square flex-col justify-between rounded-[0.75rem] p-2 transition-colors duration-(--dur-tap) sm:aspect-auto sm:min-h-24 ${inMonth ? "bg-paper hover:bg-paper-3" : "opacity-40"} ${d === today ? "shadow-[inset_0_0_0_2px_var(--brand)]" : ""}`}
            >
              <span className="tabular text-small">{Number(d.slice(8))}</span>
              {n > 0 ? (
                <span className="tabular self-start rounded-full bg-brand px-2 text-[0.75rem] font-medium text-brand-ink">{n}</span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
