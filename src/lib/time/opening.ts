/**
 * Estado "Abierto ahora" de una sede, calculado SIEMPRE en la zona horaria
 * de la clínica (p. ej. America/Lima), nunca en la del servidor ni la del
 * navegador. Función pura: recibe el instante actual para poder probarla.
 */
import type { Closure, TimeRange, Weekday, WeeklyHours } from "@/lib/content/types";

export type LocalDateTime = {
  /** "YYYY-MM-DD" en la zona de la clínica. */
  date: string;
  weekday: Weekday;
  /** Minutos desde medianoche local. */
  minutes: number;
};

export type OpeningStatus =
  | { state: "open"; closesAt: string }
  | { state: "closed"; opensAt: string; opensWeekday: Weekday; opensToday: boolean }
  | { state: "closed-indefinitely" };

const WEEKDAY_INDEX: Record<string, Weekday> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Convierte un instante (UTC) a fecha, día y minutos locales de `timeZone`. */
export function toLocal(now: Date, timeZone: string): LocalDateTime {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  const weekday = WEEKDAY_INDEX[get("weekday")];
  if (weekday === undefined) throw new Error(`Zona horaria no válida: ${timeZone}`);
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    weekday,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function toMinutes(hhmm: string): number {
  const [h = "0", m = "0"] = hhmm.split(":");
  return Number(h) * 60 + Number(m);
}

/** Suma días a una fecha "YYYY-MM-DD" sin depender de zonas horarias. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function isClosed(date: string, closures: Closure[]): boolean {
  return closures.some((c) => date >= c.from && date <= c.to);
}

function rangesFor(date: string, weekday: Weekday, hours: WeeklyHours, closures: Closure[]): TimeRange[] {
  if (isClosed(date, closures)) return [];
  return [...hours[weekday]].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
}

/**
 * ¿Está abierta la sede en `now`? Si lo está, a qué hora cierra la franja
 * actual; si no, cuándo vuelve a abrir (busca hasta 14 días adelante, para
 * cubrir vacaciones).
 */
export function getOpeningStatus(
  hours: WeeklyHours,
  closures: Closure[],
  timeZone: string,
  now: Date,
): OpeningStatus {
  const local = toLocal(now, timeZone);

  const today = rangesFor(local.date, local.weekday, hours, closures);
  for (const r of today) {
    if (local.minutes >= toMinutes(r.start) && local.minutes < toMinutes(r.end)) {
      return { state: "open", closesAt: r.end };
    }
  }
  const laterToday = today.find((r) => toMinutes(r.start) > local.minutes);
  if (laterToday) {
    return { state: "closed", opensAt: laterToday.start, opensWeekday: local.weekday, opensToday: true };
  }

  for (let i = 1; i <= 14; i++) {
    const date = addDays(local.date, i);
    const weekday = ((local.weekday + i) % 7) as Weekday;
    const first = rangesFor(date, weekday, hours, closures)[0];
    if (first) return { state: "closed", opensAt: first.start, opensWeekday: weekday, opensToday: false };
  }
  return { state: "closed-indefinitely" };
}
