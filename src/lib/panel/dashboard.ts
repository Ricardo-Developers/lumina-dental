import "server-only";
import type { AppointmentStatus } from "@/lib/booking/appointment";
import { zonedToUtc } from "@/lib/booking/zoned-time";
import type { Staff } from "@/lib/auth/staff";
import { createSessionClient } from "@/lib/supabase/server";
import { addDays, toLocal, toMinutes } from "@/lib/time/opening";

export type AgendaItem = {
  id: string;
  code: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  patient: string;
  phone: string;
  service: string;
  dentist: string;
  location: string;
};

export type Dashboard = {
  today: string;
  todayCount: number;
  weekCount: number;
  cancelledLastWeek: number;
  occupancy: number | null;
  perDay: { date: string; count: number }[];
  agenda: AgendaItem[];
  newMessages: number;
  pending: number;
  launch: { email: boolean; testimonials: boolean; siteUrl: boolean; reception: boolean } | null;
};

const AGENDA_SELECT =
  "id, code, starts_at, ends_at, status, patients(full_name, phone), services(name), dentists(title, name), locations(name)";

type Row = {
  id: string;
  code: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  patients: { full_name: string; phone: string } | null;
  services: { name: string } | null;
  dentists: { title: string; name: string } | null;
  locations: { name: string } | null;
};

export function toAgendaItem(r: Row): AgendaItem {
  return {
    id: r.id,
    code: r.code,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    status: r.status,
    patient: r.patients?.full_name ?? "",
    phone: r.patients?.phone ?? "",
    service: r.services?.name ?? "",
    dentist: r.dentists ? `${r.dentists.title} ${r.dentists.name}`.trim() : "",
    location: r.locations?.name ?? "",
  };
}
export { AGENDA_SELECT };

/**
 * Cifras del inicio del panel. Usa la sesión de quien entra: la base (RLS)
 * ya limita a un dentista a sus propias citas.
 */
export async function getDashboard(staff: Staff, timezone: string, canSeeLaunch: boolean): Promise<Dashboard> {
  const db = await createSessionClient();
  const today = toLocal(new Date(), timezone).date;
  const dayStart = (d: string) => zonedToUtc(d, "00:00", timezone).toISOString();
  const weekEnd = dayStart(addDays(today, 7));
  const tomorrow = dayStart(addDays(today, 1));

  const [agenda, week, cancelled, schedules, holidays, messages, pending, launchData] = await Promise.all([
    db.from("appointments").select(AGENDA_SELECT).gte("starts_at", dayStart(today)).lt("starts_at", tomorrow).neq("status", "cancelled").order("starts_at"),
    db.from("appointments").select("starts_at, ends_at").gte("starts_at", dayStart(today)).lt("starts_at", weekEnd).not("status", "in", "(cancelled,no_show)"),
    db.from("appointments").select("id", { count: "exact", head: true }).eq("status", "cancelled").gte("cancelled_at", dayStart(addDays(today, -7))),
    staff.role === "dentist" && staff.dentistId
      ? db.from("dentist_schedules").select("weekday, start_time, end_time").eq("dentist_id", staff.dentistId)
      : db.from("dentist_schedules").select("weekday, start_time, end_time, dentists!inner(active)").eq("dentists.active", true),
    db.from("time_blocks").select("starts_at, ends_at").is("dentist_id", null).is("location_id", null).lt("starts_at", weekEnd).gt("ends_at", dayStart(today)),
    staff.role === "dentist" ? Promise.resolve({ count: 0 }) : db.from("messages").select("id", { count: "exact", head: true }).eq("status", "new"),
    db.from("appointments").select("id", { count: "exact", head: true }).eq("status", "pending").gte("starts_at", new Date().toISOString()),
    canSeeLaunch
      ? Promise.all([
          db.from("site_settings").select("data").eq("id", 1).single(),
          db.from("testimonials").select("id", { count: "exact", head: true }).eq("is_sample", true).eq("active", true),
          db.from("staff").select("user_id", { count: "exact", head: true }).eq("role", "reception").eq("active", true),
        ])
      : Promise.resolve(null),
  ]);

  // Citas por día y minutos reservados en los próximos 7 días
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const perDay = days.map((date) => ({ date, count: 0 }));
  let bookedMinutes = 0;
  for (const a of week.data ?? []) {
    const local = toLocal(new Date(a.starts_at), timezone).date;
    const slot = perDay.find((d) => d.date === local);
    if (slot) slot.count++;
    bookedMinutes += (new Date(a.ends_at).getTime() - new Date(a.starts_at).getTime()) / 60000;
  }

  // Capacidad: horario de los especialistas en esos días, sin feriados de toda la clínica
  const closed = new Set(
    days.filter((d) => (holidays.data ?? []).some((h) => new Date(h.starts_at) <= new Date(dayStart(d)) && new Date(h.ends_at) >= new Date(dayStart(addDays(d, 1))))),
  );
  let capacity = 0;
  for (const d of days) {
    if (closed.has(d)) continue;
    const weekday = new Date(`${d}T12:00:00Z`).getUTCDay();
    for (const s of (schedules.data ?? []) as { weekday: number; start_time: string; end_time: string }[]) {
      if (s.weekday === weekday) capacity += toMinutes(s.end_time.slice(0, 5)) - toMinutes(s.start_time.slice(0, 5));
    }
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const launch = launchData
    ? {
        email: !String((launchData[0].data?.data as { contact?: { email?: string } } | undefined)?.contact?.email ?? "").endsWith(".example"),
        testimonials: (launchData[1].count ?? 0) === 0,
        siteUrl: site !== "" && !site.includes("localhost"),
        reception: (launchData[2].count ?? 0) > 0,
      }
    : null;

  return {
    today,
    todayCount: agenda.data?.length ?? 0,
    weekCount: week.data?.length ?? 0,
    cancelledLastWeek: cancelled.count ?? 0,
    occupancy: capacity > 0 ? Math.min(100, Math.round((bookedMinutes / capacity) * 100)) : null,
    perDay,
    agenda: ((agenda.data ?? []) as unknown as Row[]).map(toAgendaItem),
    newMessages: messages.count ?? 0,
    pending: pending.count ?? 0,
    launch,
  };
}
